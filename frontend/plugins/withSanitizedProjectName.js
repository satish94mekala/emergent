const { withSettingsGradle } = require("@expo/config-plugins");

/**
 * Config plugin that sanitizes the rootProject.name in settings.gradle.
 * 
 * The deployment pipeline sets expo.name to "Exceed Ent." which contains
 * a trailing period that Gradle 8.x rejects. This plugin replaces the
 * rootProject.name with a sanitized version (alphanumeric + hyphens only).
 */
function withSanitizedProjectName(config) {
  return withSettingsGradle(config, (mod) => {
    const contents = mod.modResults.contents;
    
    // Match rootProject.name = '...' or rootProject.name = "..."
    const regex = /rootProject\.name\s*=\s*['"](.+?)['"]/;
    const match = contents.match(regex);
    
    if (match) {
      const originalName = match[1];
      // Remove any characters that are not alphanumeric, spaces, or hyphens
      // Then replace spaces with hyphens, trim, and remove leading/trailing dots
      const sanitized = originalName
        .replace(/[^a-zA-Z0-9\s-]/g, '')  // Remove special chars (including dots)
        .trim()
        .replace(/\s+/g, '-')              // Replace spaces with hyphens
        .replace(/^-+|-+$/g, '');          // Remove leading/trailing hyphens
      
      const safeName = sanitized || 'ExceedEnt';  // Fallback if empty
      
      mod.modResults.contents = contents.replace(
        regex,
        `rootProject.name = '${safeName}'`
      );
      
      console.log(`[withSanitizedProjectName] Sanitized project name: "${originalName}" → "${safeName}"`);
    }
    
    return mod;
  });
}

module.exports = withSanitizedProjectName;
