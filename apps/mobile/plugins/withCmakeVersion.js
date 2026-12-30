const { withProjectBuildGradle } = require('expo/config-plugins');

// Android's bundled CMake 3.22.1 ships Ninja 1.10.2, which fails on the
// React Native 0.89 / Expo SDK 59 native modules. Pin every Android module
// to an SDK-managed CMake instead of patching files inside the Android SDK.
const CMAKE_VERSION = '3.31.6';
const MARKER = 'erpkae: pin SDK-managed CMake for every Android module';

module.exports = function withCmakeVersion(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('withCmakeVersion: expected a Groovy root build.gradle');
    }
    if (cfg.modResults.contents.includes(MARKER)) {
      return cfg;
    }
    const block =
      `// ${MARKER}\n` +
      'subprojects { subproject ->\n' +
      "  ['com.android.application', 'com.android.library'].each { pluginId ->\n" +
      '    subproject.plugins.withId(pluginId) {\n' +
      `      subproject.android.externalNativeBuild.cmake.version = '${CMAKE_VERSION}'\n` +
      '    }\n' +
      '  }\n' +
      '}\n';
    // Must be registered before the Expo/React Native root plugins configure
    // subprojects; setting the version after evaluation throws "too late".
    const anchor = 'apply plugin: "expo-root-project"';
    if (!cfg.modResults.contents.includes(anchor)) {
      throw new Error(`withCmakeVersion: missing anchor: ${anchor}`);
    }
    cfg.modResults.contents = cfg.modResults.contents.replace(anchor, `${block}${anchor}`);
    return cfg;
  });
};

module.exports.CMAKE_VERSION = CMAKE_VERSION;
