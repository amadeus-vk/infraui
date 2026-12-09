import fallbackVersion from './version.json';

const buildMetadata = typeof __INFRAUI_BUILD__ === 'undefined'
  ? fallbackVersion
  : __INFRAUI_BUILD__;

export default buildMetadata;
