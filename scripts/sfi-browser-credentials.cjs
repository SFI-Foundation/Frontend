/* Explicit local-only verification input. Never log or include identity inputs in artifacts. */
const fs = require('node:fs');
module.exports = function () {
  let identity;
  if (process.env.SFI_ADMIN_ENV_FILE) {
    const values = require('node:util').parseEnv(fs.readFileSync(process.env.SFI_ADMIN_ENV_FILE, 'utf8'));
    identity = {uid: values.ADMIN_UID, password: values.ADMIN_PASSWORD};
  } else {
    identity = JSON.parse(fs.readFileSync(process.env.SFI_NAV_STAFF_CONFIGURATION, 'utf8'));
  }
  if (!identity.uid || !identity.password) throw new Error('Explicit local verification identity required');
  return identity;
};
