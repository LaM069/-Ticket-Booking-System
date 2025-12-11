const express = require('express');
const cors = require('cors');
require('dotenv').config();

const showsRouter = require('./routes/shows');
const bookingsRouter = require('./routes/bookings');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api', showsRouter);
app.use('/api', bookingsRouter);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});
