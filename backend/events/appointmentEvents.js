const EventEmitter = require('events');

// Custom EventEmitter subclass for appointment domain events
class AppointmentEvents extends EventEmitter {}

// Export ONE shared singleton instance across the application
module.exports = new AppointmentEvents();
