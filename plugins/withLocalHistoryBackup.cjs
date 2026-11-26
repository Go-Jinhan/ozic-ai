const {
  withAppDelegate,
  withAndroidManifest,
  withDangerousMod,
  AndroidConfig,
} = require('expo/config-plugins');
const { mkdir, writeFile } = require('node:fs/promises');
const { join } = require('node:path');

const exclusions = '    <exclude domain="file" path="ozic-history" />';
const backupRules = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
${exclusions}
</full-backup-content>
`;
const extractionRules = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
${exclusions}
  </cloud-backup>
  <device-transfer>
${exclusions}
  </device-transfer>
</data-extraction-rules>
`;

function excludeIosHistory(contents) {
  if (contents.includes('// ozic-history-backup-exclusion')) return contents;
  const signature = /(didFinishLaunchingWithOptions[^]*?\)\s*->\s*Bool\s*\{)/;
  if (!signature.test(contents))
    throw new Error(
      'Cannot install Ozic history backup exclusion in AppDelegate',
    );
  return contents.replace(
    signature,
    `$1
    // ozic-history-backup-exclusion
    do {
      var historyDirectory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("ozic-history", isDirectory: true)
      try FileManager.default.createDirectory(at: historyDirectory, withIntermediateDirectories: true)
      var historyValues = URLResourceValues()
      historyValues.isExcludedFromBackup = true
      try historyDirectory.setResourceValues(historyValues)
    } catch {
      NSLog("Unable to configure local history backup exclusion")
    }
`,
  );
}

module.exports = function withLocalHistoryBackup(config) {
  config = withAppDelegate(config, (mod) => {
    if (mod.modResults.language !== 'swift')
      throw new Error('Ozic history expects the Expo Swift AppDelegate');
    mod.modResults.contents = excludeIosHistory(mod.modResults.contents);
    return mod;
  });
  config = withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      mod.modResults,
    );
    application.$['android:fullBackupContent'] = '@xml/ozic_backup_rules';
    application.$['android:dataExtractionRules'] =
      '@xml/ozic_data_extraction_rules';
    return mod;
  });
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const directory = join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/res/xml',
      );
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, 'ozic_backup_rules.xml'), backupRules);
      await writeFile(
        join(directory, 'ozic_data_extraction_rules.xml'),
        extractionRules,
      );
      return mod;
    },
  ]);
};
module.exports.excludeIosHistory = excludeIosHistory;
module.exports.backupRules = backupRules;
module.exports.extractionRules = extractionRules;
