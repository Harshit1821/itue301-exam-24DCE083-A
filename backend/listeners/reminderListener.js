const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const startTime = new Date().toISOString();
    console.log(
      `[REMINDER] start | ${startTime} | appointmentNo=${payload.appointmentNo} | doctor=${payload.doctorName} | slot=${payload.timeSlot}`
    );

    await delay(2000);

    const endTime = new Date().toISOString();
    console.log(
      `[REMINDER] done | ${endTime} | appointmentNo=${payload.appointmentNo} | SMS reminder sent`
    );
  } catch (err) {
    console.error(`[REMINDER] error | ${new Date().toISOString()} |`, err.message);
  }
});
