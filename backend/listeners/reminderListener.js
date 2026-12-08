const appointmentEvents = require('../events/appointmentEvents');

// Subscribe to 'appointment-booked' event to simulate an async reminder notification
appointmentEvents.on('appointment-booked', ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    const formattedDate = new Date(date).toISOString().slice(0, 10);
    console.log(
      `[REMINDER] start [${new Date().toISOString()}] for ${appointmentNo} (Dr. ${doctorName}, ${formattedDate} at ${timeSlot})`
    );

    // Non-blocking 2-second background reminder job
    setTimeout(() => {
      try {
        console.log(`[REMINDER] done [${new Date().toISOString()}] for ${appointmentNo}`);
      } catch (timerErr) {
        console.error('[REMINDER] timer error:', timerErr.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
