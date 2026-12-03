//! TypeScript bindings for the Tauri command layer.
//!
//! The command list is added in batches while the frontend migrates from raw
//! `invoke` calls. Runtime registration still lives in [`crate::run`]; this
//! module only feeds the exporter until every command is collected.

use tauri_specta::collect_commands;

/// Builder shared by the runtime (once complete) and the binding exporter.
pub fn builder() -> tauri_specta::Builder<tauri::Wry> {
    tauri_specta::Builder::<tauri::Wry>::new()
        .commands(collect_commands![
            crate::interface::chapters::get_saved_chapters,
            crate::interface::chapters::save_chapters,
            crate::interface::downloads::android_download_destination,
            crate::interface::downloads::mobile_export_download,
            crate::interface::commands::app_check_update,
            crate::interface::commands::app_health,
            crate::interface::commands::app_open_download_page,
            crate::interface::commands::app_open_release_notes,
            crate::interface::commands::bili_comment_emotes,
            crate::interface::commands::bili_comment_like,
            crate::interface::commands::bili_comment_replies,
            crate::interface::commands::bili_comment_reply,
            crate::interface::commands::bili_comment_reply_page,
            crate::interface::commands::bili_comments,
            crate::interface::commands::bili_danmaku,
            crate::interface::commands::bili_open_verification_page,
            crate::interface::commands::bili_personalized_feed,
            crate::interface::commands::bili_playback_source,
            crate::interface::commands::bili_search,
            crate::interface::commands::bili_search_suggestions,
            crate::interface::commands::bili_video_description,
            crate::interface::commands::bili_video_pagelist,
            crate::interface::commands::bili_video_parts,
            crate::interface::commands::bili_video_source,
            crate::interface::commands::bili_video_source_v2,
            crate::interface::commands::bili_warm_playback,
            crate::interface::commands::collections_change,
            crate::interface::commands::collections_import_seasons,
            crate::interface::commands::collections_list,
            crate::interface::commands::feedback_open_link,
            crate::interface::commands::library_history_presence,
            crate::interface::commands::library_recent,
            crate::interface::commands::library_record_play,
            crate::interface::commands::library_remove_history,
            crate::interface::commands::library_save_track,
            crate::interface::commands::library_summary,
            crate::interface::commands::library_toggle_favorite,
            crate::interface::commands::library_tracks,
            crate::interface::commands::library_update_metadata,
            crate::interface::commands::lyrics_clear,
            crate::interface::commands::lyrics_complete_selected,
            crate::interface::commands::lyrics_get,
            crate::interface::commands::lyrics_restore_selected,
            crate::interface::commands::lyrics_save,
            crate::interface::commands::lyrics_save_with_metadata,
            crate::interface::commands::lyrics_search,
            crate::interface::commands::lyrics_set_bias,
            crate::interface::commands::metadata_catalog_search,
            crate::interface::commands::playlist_add_track,
            crate::interface::commands::playlist_add_tracks,
            crate::interface::commands::playlist_create,
            crate::interface::commands::playlist_delete,
            crate::interface::commands::playlist_remove_track,
            crate::interface::commands::playlist_remove_tracks,
            crate::interface::commands::playlist_rename,
            crate::interface::commands::playlist_reorder,
            crate::interface::commands::playlist_replace_video,
            crate::interface::commands::playlist_tracks,
            crate::interface::commands::playlists_list,
            crate::interface::commands::search_history_clear,
            crate::interface::commands::search_history_list,
            crate::interface::batch_matching::batch_match_commit,
            crate::interface::batch_matching::batch_match_commit_v2,
            crate::interface::batch_matching::batch_match_snapshot,
            crate::interface::batch_matching::lyric_match_version,
            crate::interface::imported_entries::playlist_import_bind,
            crate::interface::imported_entries::playlist_import_contexts,
            crate::interface::imported_entries::playlist_import_entries,
            crate::interface::imported_entries::playlist_import_remove_missing,
            crate::interface::imported_entries::playlist_import_seed,
            crate::interface::linked_batch_matching::linked_batch_match_job,
            crate::interface::linked_batch_matching::linked_batch_match_start,
            crate::interface::linked_batch_matching::linked_batch_match_update,
            crate::interface::linked_folders::bili_linked_change,
            crate::interface::linked_folders::bili_linked_create,
            crate::interface::linked_folders::bili_linked_folder,
            crate::interface::linked_folders::bili_linked_matched_covers,
            crate::interface::linked_folders::bili_linked_refresh,
            crate::interface::linked_folders::bili_linked_remove_selected,
            crate::interface::linked_folders::bili_linked_unlink,
            crate::interface::list_preferences::list_preferences,
            crate::interface::list_preferences::list_preferences_save,
            crate::interface::downloads::download_remove_many,
            // `download_track` stays registered for compatibility but has more
            // arguments than specta supports (10); callers should use the v2
            // request-object command below.
            crate::interface::downloads::download_track_v2,
            crate::interface::downloads::downloads_list,
            crate::interface::downloads::mobile_download_directory,
            crate::interface::media::bili_creator_catalog,
            crate::interface::media::bili_creator_catalog_v2,
            crate::interface::media::bili_media_options,
            crate::interface::media::bili_season,
            crate::interface::media::bili_season_cover,
            crate::interface::media::bili_subtitle_lines,
            crate::interface::media::bili_subtitles,
            crate::interface::media::bili_video_chapters,
            crate::interface::media::listening_hydrate_tags,
            crate::interface::media::listening_record,
            crate::interface::media::listening_scope,
            crate::interface::media::listening_statistics,
            crate::interface::media::media_preferences,
            crate::interface::media::media_set_preferences,
            crate::interface::media::media_set_subtitle_preference,
            crate::interface::playback::collection_progress,
            crate::interface::playback::playback_checkpoint,
            crate::interface::playback::playback_position,
            crate::interface::playback::track_playback_plan,
            crate::interface::playback::track_playback_url,
            crate::interface::playback_cache::offline_playable_tracks,
            crate::interface::playback_cache::playback_cache_clear,
            crate::interface::playback_cache::playback_cache_limit,
            crate::interface::playback_cache::playback_cache_status,
            crate::interface::playlist_import::external_playlist_read,
            crate::interface::playlist_import::playlist_import_archive,
            crate::interface::playlist_import::playlist_import_commit,
            crate::interface::playlist_import::playlist_import_scope,
            crate::interface::account::account_session,
            crate::interface::account::bili_account_profile,
            crate::interface::account::bili_favorite_folders,
            crate::interface::account::bili_favorite_videos,
            crate::interface::account::bili_logout,
            crate::interface::account::bili_qr_login_generate,
            crate::interface::account::bili_qr_login_poll,
            crate::interface::account::bili_subscribed_seasons,
            crate::interface::feedback::confirm_tracked_feedback,
            crate::interface::feedback::feedback_account,
            crate::interface::feedback::get_feedback_policy,
            crate::interface::feedback::get_tracked_feedback_status,
            crate::interface::feedback::get_tracked_feedback_updates,
            crate::interface::feedback::list_tracked_feedback,
            crate::interface::feedback::preview_feedback_diagnostic,
            crate::interface::feedback::submit_app_feedback,
            crate::interface::feedback::submit_tracked_feedback_follow_up,
            crate::interface::recommendation::netease_qr_login_cancel,
            crate::interface::recommendation::netease_qr_login_generate,
            crate::interface::recommendation::netease_qr_login_poll,
            crate::interface::recommendation::netease_web_login,
            crate::interface::recommendation::netease_web_login_cancel,
            crate::interface::recommendation::recommendation_bind,
            crate::interface::recommendation::recommendation_bind_manual,
            crate::interface::recommendation::recommendation_clear_all,
            crate::interface::recommendation::recommendation_daily,
            crate::interface::recommendation::recommendation_match_fail,
            crate::interface::recommendation::recommendation_match_fail_v2,
            crate::interface::recommendation::recommendation_match_reset,
            crate::interface::recommendation::recommendation_prepare_tracks,
            crate::interface::recommendation::recommendation_refresh,
            crate::interface::recommendation::recommendation_source_remove,
            crate::interface::recommendation::recommendation_source_rename,
            crate::interface::recommendation::recommendation_sources,
            crate::interface::visibility::content_visibility,
            crate::interface::visibility::content_visibility_save,
        ])
        .error_handling(tauri_specta::ErrorHandlingMode::Throw)
        .function_casing(tauri_specta::Casing::CamelCase)
        // The existing JS contract already receives these values as numbers
        // (Tauri serializes i64/u64 as JSON numbers), so keep the same shape
        // instead of switching the frontend to BigInt.
        .dangerously_cast_bigints_to_number()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn export_bindings() {
        let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../src/services/bindings.gen.ts");
        let parent = path.parent().expect("bindings path has a parent");
        std::fs::create_dir_all(parent).expect("create bindings directory");
        builder()
            .export(specta_typescript::Typescript::default(), path)
            .expect("export command bindings");
    }
}
