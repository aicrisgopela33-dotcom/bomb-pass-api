// Builds the Express app. Does NOT start listening - server.js does that.
const path = require('node:path');
const express = require('express');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

app.use(express.json());
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Hub Contract: every endpoint lives under /api/v1
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
