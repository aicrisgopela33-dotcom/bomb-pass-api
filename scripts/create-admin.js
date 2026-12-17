const { User, sequelize } = require('../src/models');
const { hash } = require('../src/security/password');

async function provision() {
  const { ADMIN_SCHOOL_ID: schoolId, ADMIN_PASSWORD: password } = process.env;
  if (!schoolId || !password) throw new Error('Both administrator settings are required.');
  if (!/^\d{4}-\d{4}$/.test(schoolId)) throw new Error('Administrator school ID must use 0000-0000 format.');
  if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Administrator password must be at least 12 characters and at most 72 bytes.');
  }

  const [admin, created] = await User.findOrCreate({
    where: { school_id: schoolId },
    defaults: {
      full_name: 'Library Administrator',
      email: schoolId + '@admin.invalid',
      role: 'ADMIN',
      password_hash: await hash(password),
    },
  });
  if (admin.role !== 'ADMIN') throw new Error('The configured administrator school ID belongs to another role.');
  console.log(created ? 'Administrator created.' : 'Administrator already exists.');
}

provision()
  .catch((error) => {
    console.error('Administrator setup failed:', error.name === 'Error' ? error.message : error.name);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
