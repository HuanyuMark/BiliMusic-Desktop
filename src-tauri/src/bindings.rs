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
            crate::interface::list_preferences::list_preferences,
            crate::interface::list_preferences::list_preferences_save,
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
