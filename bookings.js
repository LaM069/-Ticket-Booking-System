const express = require('express');
const db = require('../db');

const router = express.Router();

router.post('/shows/:id/book', async (req, res) => {
  const showId = Number(req.params.id);
  const { user_identifier, seat_numbers } = req.body;

  if (Number.isNaN(showId)) {
    return res.status(400).json({ error: 'Invalid show id' });
  }
  if (!Array.isArray(seat_numbers) || seat_numbers.length === 0) {
    return res.status(400).json({ error: 'No seats requested' });
  }

  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    const seatResult = await client.query(
      `SELECT id, seat_number, is_booked
       FROM seats
       WHERE show_id = $1
         AND seat_number = ANY($2::int[])
         AND is_booked = FALSE
       FOR UPDATE`,
      [showId, seat_numbers]
    );

    if (seatResult.rows.length !== seat_numbers.length) {
      await client.query('ROLLBACK');
      return res
        .status(409)
        .json({ error: 'One or more seats already booked', status: 'FAILED' });
    }

    const bookingResult = await client.query(
      `INSERT INTO bookings (show_id, user_identifier, status)
       VALUES ($1, $2, 'PENDING')
       RETURNING *`,
      [showId, user_identifier || null]
    );
    const booking = bookingResult.rows[0];

    const seatIds = seatResult.rows.map((s) => s.id);

    const values = seatIds
      .map((seatId, idx) => `($1, $${idx + 2})`)
      .join(',');
    await client.query(
      `INSERT INTO booking_seats (booking_id, seat_id)
       VALUES ${values}`,
      [booking.id, ...seatIds]
    );

    await client.query(
      `UPDATE seats
       SET is_booked = TRUE
       WHERE id = ANY($1::int[])`,
      [seatIds]
    );

    const confirmResult = await client.query(
      `UPDATE bookings
       SET status = 'CONFIRMED', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [booking.id]
    );

    await client.query('COMMIT');
    res.status(201).json(confirmResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Booking failed', status: 'FAILED' });
  } finally {
    client.release();
  }
});

module.exports = router;
