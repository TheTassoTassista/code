use std::{ptr::NonNull, sync::Arc};

use anyhow::Context;

use crate::{
    SandboxEnv,
    ffi::{
        IcarusSandboxCommand,
        child::IcarusSandboxChild,
        op::{free, try_return},
    },
};

pub struct IcarusSandboxEnv {
    pub(super) env: SandboxEnv,
    pub(super) rt: Arc<tokio::runtime::Runtime>,
}

/// Creates a sandbox environment and returns an opaque, Rust-owned handle.
///
/// # Safety
///
/// If `out_env` is non-null, it must be properly aligned and valid for writing
/// a `*mut IcarusSandboxEnv`. It must not currently contain an owned handle.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn icarus_sandbox_create_env(
    out_env: *mut *mut IcarusSandboxEnv,
) -> bool {
    // SAFETY: The function's safety contract requires `out_env` to point to
    // valid, writable pointer storage when non-null.
    unsafe {
        try_return(out_env, || {
            let rt = tokio::runtime::Builder::new_current_thread()
                .build()
                .context("creating tokio runtime")?;
            let env = rt.block_on(SandboxEnv::new())?;
            Ok(IcarusSandboxEnv {
                env,
                rt: Arc::new(rt),
            })
        })
    }
}

/// Creates an environment that launches processes without sandboxing.
///
/// This applies no filesystem or network isolation. Sandbox-specific options,
/// including `die_with_parent`, are not enforced. Use [`icarus_sandbox_spawn`]
/// to launch processes and [`icarus_sandbox_env_free`] to release the handle.
///
/// # Safety
///
/// If `out_env` is non-null, it must be properly aligned and valid for writing
/// a `*mut IcarusSandboxEnv`. It must not currently contain an owned handle.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn icarus_sandbox_create_noop_env(
    out_env: *mut *mut IcarusSandboxEnv,
) -> bool {
    // SAFETY: The caller guarantees valid, writable pointer storage when non-null.
    unsafe {
        try_return(out_env, || {
            let rt = tokio::runtime::Builder::new_current_thread()
                .enable_all()
                .build()
                .context("creating tokio runtime")?;
            Ok(IcarusSandboxEnv {
                env: SandboxEnv::noop(),
                rt: Arc::new(rt),
            })
        })
    }
}

/// Frees a sandbox or no-op environment.
///
/// Children spawned through the environment remain usable after the environment
/// is freed because they retain the runtime needed for asynchronous operations.
///
/// # Safety
///
/// `env` must be null or a pointer returned by
/// [`icarus_sandbox_create_env`] or [`icarus_sandbox_create_noop_env`]
/// that has not already been freed.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn icarus_sandbox_env_free(env: *mut IcarusSandboxEnv) {
    // SAFETY: The function's safety contract requires every non-null pointer
    // to be a uniquely owned allocation returned by `try_return`.
    unsafe { free(env) };
}

/// Spawns a sandboxed child and consumes `*command`.
///
/// Once a non-null command handle has been validated, `*command` is set to
/// null and the command is consumed whether spawning succeeds or fails.
///
/// # Safety
///
/// `env` must point to a live environment returned by
/// [`icarus_sandbox_create_env`] or [`icarus_sandbox_create_noop_env`]
/// and must not be freed for the duration of
/// this call. `command` must point to valid, writable pointer storage, and a
/// non-null `*command` must be a uniquely owned handle returned by
/// [`crate::ffi::icarus_sandbox_prepare_command`]. If `out_child` is
/// non-null, it must be properly aligned and valid for writing a
/// `*mut IcarusSandboxChild`, and must not contain an owned handle.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn icarus_sandbox_spawn(
    env: *const IcarusSandboxEnv,
    command: *mut *mut IcarusSandboxCommand,
    out_child: *mut *mut IcarusSandboxChild,
) -> bool {
    let spawn = move || {
        // SAFETY: The caller guarantees that `env` points to a live environment
        // which remains valid for the duration of this call.
        let env = unsafe { env.as_ref() }.context("`env` must not be null")?;

        // SAFETY: The caller guarantees that `command` points to valid,
        // writable storage containing a command handle.
        let command_slot = unsafe { command.as_mut() }
            .context("`command` must not be null")?;
        let command = std::mem::replace(command_slot, std::ptr::null_mut());
        let command =
            NonNull::new(command).context("`*command` must not be null")?;

        // SAFETY: The command pointer was returned by `try_return` during
        // command preparation. Its ownership was removed from the caller by
        // replacing the caller's pointer with null above.
        let command = unsafe { Box::from_raw(command.as_ptr()) };
        let IcarusSandboxCommand { inner: command } = *command;

        let child = env
            .rt
            .block_on(env.env.spawn(command))
            .context("spawning sandboxed child")?;
        Ok(IcarusSandboxChild {
            inner: child,
            rt: Arc::clone(&env.rt),
        })
    };

    // SAFETY: The function's safety contract requires `out_child` to point to
    // valid, writable pointer storage when non-null.
    unsafe { try_return(out_child, spawn) }
}
