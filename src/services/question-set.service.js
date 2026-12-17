const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const sets = require('../repositories/question-set.repository');
const { assertOwner, editableSet } = require('./question-bank.service');

const coverDir = path.resolve(__dirname, '../../uploads/covers');

async function list(user, query) {
  const { page = 1, limit = 20, sort = 'question_set_id', order = 'ASC', q } = query;
  const { rows, count } = await sets.findPage(user.role === 'ADMIN' ? null : user.user_id, {
    page, limit, sort, order, q,
  });
  return { data: rows, meta: { page, limit, total: count, pages: Math.ceil(count / limit) } };
}

async function getOne(id, user, include) {
  const set = include ? await sets.findWithQuestions(id) : await sets.findById(id);
  assertOwner(set, user, !include);
  return set;
}

function create(data, user) {
  return sets.create({ ...data, owner_user_id: user.user_id });
}

function update(id, changes, user) {
  return editableSet(id, user, (set, transaction) => set.update(changes, { transaction }), true);
}

async function deleteCover(coverPath) {
  if (/^\/uploads\/covers\/[0-9a-f-]+\.(png|jpg)$/.test(coverPath ?? '')) {
    await fs.rm(path.join(coverDir, path.basename(coverPath)), { force: true }).catch((error) => {
      console.error('Could not clean up an unused cover:', error.code);
    });
  }
}

async function remove(id, user) {
  const coverPath = await editableSet(id, user, async (set, transaction) => {
    await set.destroy({ transaction });
    return set.cover_path;
  }, true);
  await deleteCover(coverPath);
}

async function uploadCover(id, file, user) {
  const name = randomUUID() + '.' + file.extension;
  const coverPath = '/uploads/covers/' + name;
  let previous;
  const saved = await editableSet(id, user, async (set, transaction) => {
    previous = set.cover_path;
    await fs.mkdir(coverDir, { recursive: true });
    await fs.writeFile(path.join(coverDir, name), file.buffer, { flag: 'wx' });
    return set.update({ cover_path: coverPath }, { transaction });
  }).catch(async (error) => {
    await deleteCover(coverPath);
    throw error;
  });
  await deleteCover(previous);
  return saved;
}

module.exports = { list, getOne, create, update, remove, uploadCover };
