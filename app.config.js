/**
 * app.json holds the settings. This adds one for the website only: there the app lives under an
 * address of its own, which scripts/build-web.mjs passes on. Phone builds never have it.
 */
module.exports = ({ config }) => {
  const baseUrl = process.env.WEB_BASE_URL;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
