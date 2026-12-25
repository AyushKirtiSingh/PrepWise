const cron = require("node-cron");
const Notification = require("../models/Notification");
const { getProfilesByFilter } = require("./profile");
const {
  buildConsistencySummary,
  toDateStr,
  diffCalendarDays,
} = require("../controllers/consistencyController");

const startCronJobs = () => {
  // runs every day at midnight 00:00
  cron.schedule("0 0 * * *", async () => {
    console.log("Running daily consistency check...");

    try {
      const today = toDateStr(new Date());
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      const yesterdayStr = toDateStr(yesterday);

      // get all users
      const users = await getProfilesByFilter();

      for (const user of users) {
        const userId = user._id;
        const summary = await buildConsistencySummary(userId);

        // Never insert or overwrite ActivityLog documents for inactive days.
        // Only send reminder notifications based on the user's real last active study date.
        if (!summary.lastActiveDate) {
          continue;
        }

        const wasActiveYesterday =
          summary.lastActiveDate === yesterdayStr || summary.lastActiveDate === today;

        if (!wasActiveYesterday) {
          const missedDays = diffCalendarDays(summary.lastActiveDate, today) - 1;

          const startOfDay = new Date(`${today}T00:00:00.000Z`);
          const alreadySentToday = await Notification.exists({
            userId,
            type: "warning",
            createdAt: { $gte: startOfDay },
          });

          if (!alreadySentToday) {
            if (missedDays === 1) {
              await Notification.create({
                userId,
                message: "You missed yesterday's task. Stay consistent to reach your goal!",
                type: "warning",
              });
            } else if (missedDays === 3) {
              await Notification.create({
                userId,
                message: "You have been inactive for 3 days. Don't break your momentum!",
                type: "warning",
              });
            } else if (missedDays === 7) {
              await Notification.create({
                userId,
                message: "7 days inactive! Your goal is still waiting. Come back and start fresh!",
                type: "warning",
              });
            }
          }

          console.log(`User ${user.name} inactive for ${missedDays} days`);
        } else {
          console.log(`User ${user.name} was active yesterday`);
        }
      }

      console.log("Daily consistency check complete");
    } catch (error) {
      console.log("Cron job error:", error.message);
    }
  });

  console.log("Cron jobs started");
};

module.exports = startCronJobs;
