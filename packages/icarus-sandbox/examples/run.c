/*
 * Arguments and paths must be UTF-8. Unlike run.rs, output is inherited
 * directly instead of being forwarded with a "child:" prefix.

 */
#include "icarus_sandbox.h"

#include <inttypes.h>
#include <stdio.h>
#include <string.h>

static IcarusSandboxString string_view(const char *value)
{
	return (IcarusSandboxString){value, strlen(value)};
}

static void report_error(const char *operation)
{
	const char *message = NULL;
	size_t length = 0;
	icarus_sandbox_get_last_error(&message, &length);
	fprintf(stderr, "%s: ", operation);
	if (length != 0) {
		fwrite(message, 1, length, stderr);
	}
	fputc('\n', stderr);
}

int main(int argc, char **argv)
{
	bool handled = false;
	if (!icarus_sandbox_helper_run_default(&handled)) {
		report_error("Running sandbox helper");
		return EXIT_FAILURE;
	}
	if (handled) {
		return EXIT_SUCCESS;
	}

	int result = EXIT_FAILURE;
	IcarusSandboxEnv *env = NULL;
	IcarusSandboxCommand *command = NULL;
	IcarusSandboxChild *child = NULL;
	IcarusSandboxExitStatus status = {0};
	IcarusSandboxCommandView view = {0};
	IcarusSandboxString *read_paths = calloc((size_t)argc, sizeof(*read_paths));
	IcarusSandboxString *write_paths = calloc((size_t)argc, sizeof(*write_paths));
	IcarusSandboxString *args = calloc((size_t)argc, sizeof(*args));
	if (!read_paths || !write_paths || !args) {
		fprintf(stderr, "Allocating command arguments failed.\n");
		goto cleanup;
	}

	view.read_only_paths.ptr = read_paths;
	view.read_write_paths.ptr = write_paths;
	view.args.ptr = args;
	int index = 1;
	for (; index < argc; ++index) {
		const char *option = argv[index];
		if (strcmp(option, "--") == 0) {
			++index;
			break;
		}
		if (option[0] != '-') {
			break;
		}
		if (strcmp(option, "--read") != 0 && strcmp(option, "--write") != 0 && strcmp(option, "--cwd") != 0) {
			goto usage;
		}
		if (++index == argc) {
			goto usage;
		}
		IcarusSandboxString path = string_view(argv[index]);
		if (strcmp(option, "--read") == 0) {
			read_paths[view.read_only_paths.len++] = path;
		} else if (strcmp(option, "--write") == 0) {
			write_paths[view.read_write_paths.len++] = path;
		} else {
			view.working_directory = (IcarusSandboxStringOption){path.ptr, path.len};
		}
	}
	if (index == argc) {
		goto usage;
	}
	view.executable = string_view(argv[index++]);
	for (; index < argc; ++index) {
		args[view.args.len++] = string_view(argv[index]);
	}
	view.allow_network = true;
	view.die_with_parent = true;
	view.child_stdin = ICARUS_SANDBOX_STDIO_NULL;
	view.child_stdout = ICARUS_SANDBOX_STDIO_INHERIT;
	view.child_stderr = ICARUS_SANDBOX_STDIO_INHERIT;
	view.app_container_name = string_view("IcarusMinecraftSandbox");
	view.app_container_description = string_view("Sandbox for Minecraft instances created by icarus-sandbox");

	if (!icarus_sandbox_create_env(&env)) {
		report_error("Creating sandbox environment");
		goto cleanup;
	}
	if (!icarus_sandbox_prepare_command(view, &command)) {
		report_error("Preparing sandbox command");
		goto cleanup;
	}
	/* Spawn consumes the command and clears its handle, even on failure. */
	if (!icarus_sandbox_spawn(env, &command, &child)) {
		report_error("Spawning sandboxed process");
		goto cleanup;
	}
	if (!icarus_sandbox_child_wait(child, &status)) {
		report_error("Waiting for sandboxed process");
		icarus_sandbox_child_kill(child);
		goto cleanup;
	}
	if (!status.success) {
		if (status.has_code) {
			fprintf(stderr, "Sandboxed process exited with code %" PRId32 ".\n", status.code);
		} else {
			fprintf(stderr, "Sandboxed process terminated without an exit code.\n");
		}
		goto cleanup;
	}
	result = EXIT_SUCCESS;
	goto cleanup;

usage:
	fprintf(stderr, "Usage: %s [--read PATH] [--write PATH] [--cwd PATH] [--] EXECUTABLE [ARGS...]\n", argv[0]);
cleanup:
	icarus_sandbox_child_free(child);
	icarus_sandbox_command_free(command);
	icarus_sandbox_env_free(env);
	free(args);
	free(write_paths);
	free(read_paths);
	return result;
}
