//! Theseus tag management interface
use crate::ErrorKind;
use crate::state::CachedEntry;
pub use crate::{
    State,
    state::{Category, GameVersion, Loader},
};

/// Get category tags
#[tracing::instrument]
pub async fn get_category_tags() -> crate::Result<Vec<Category>> {
    let state = State::get().await?;
    let categories =
        CachedEntry::get_categories(None, &state.pool, &state.api_semaphore)
            .await?
            .ok_or(ErrorKind::NoValueFor("category tags".to_string()))?;

    Ok(categories)
}

/// Get loader tags
#[tracing::instrument]
pub async fn get_loader_tags() -> crate::Result<Vec<Loader>> {
    let state = State::get().await?;
    let loaders =
        CachedEntry::get_loaders(None, &state.pool, &state.api_semaphore)
            .await?
            .ok_or(ErrorKind::NoValueFor("loader tags".to_string()))?;

    Ok(loaders)
}

/// Get game version tags
#[tracing::instrument]
pub async fn get_game_version_tags() -> crate::Result<Vec<GameVersion>> {
    let state = State::get().await?;
    let game_versions =
        CachedEntry::get_game_versions(None, &state.pool, &state.api_semaphore)
            .await?
            .ok_or(ErrorKind::NoValueFor("game version tags".to_string()))?;

    Ok(game_versions)
}
