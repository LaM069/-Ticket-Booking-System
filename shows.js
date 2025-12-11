const express = require('express');
const db = require('../db');

const router = express.Router();

router.post('/admin/shows', async (req, res) => {
  try {
    const { name, start_time, total_seats } = req.body;
    if (!name || !start_time || !total_seats) {
      return res.status(400).json({ error: 'Missing fields' });
    }

    const client = await db.getClient();
    try {
      await client.query('BEGIN');

      const showResult = await client.query(
        `INSERT INTO shows (name, start_time, total_seats)
         VALUES ($1, $2, $3) RETURNING *`,
        [name, start_time, total_seats]
      );
      const show = showResult.rows[0];

      const seatValues = [];
      for (let i = 1; i <= total_seats; i++) {
        seatValues.push(`(${show.id}, ${i}, FALSE)`);
      }
      await client.query(
        `INSERT INTO seats (show_id, seat_number, is_booked)
         VALUES ${seatValues.join(',')}`
      );

      await client.query('COMMIT');
      res.status(201).json(show);
    } catch (e) {
      await client.query('ROLLBACK');
      console.error(e);
      res.status(500).json({ error: 'Failed to create show' });
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/shows', async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, start_time, total_seats FROM shows ORDER BY start_time ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch shows' });
  }
});

router.get('/shows/:id', async (req, res) => {
  const showId = Number(req.params.id);
  if (Number.isNaN(showId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  try {
    const showResult = await db.query(`SELECT * FROM shows WHERE id = $1`, [
      showId,
    ]);
    if (showResult.rows.length === 0) {
      return res.status(404).json({ error: 'Show not found' });
    }

    const seatsResult = await db.query(
      `SELECT id, seat_number, is_booked FROM seats 
       WHERE show_id = $1 ORDER BY seat_number ASC`,
      [showId]
    );

    res.json({
      show: showResult.rows[0],
      seats: seatsResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch show' });
  }
});

module.exports = router;
