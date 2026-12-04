
const User = require("../models/User");
const Chat = require("../models/Chat");

const getDashboardStats = async (req, res) => {
  try {
    const [totalUsers, totalChats, messageStats] = await Promise.all([
      User.countDocuments(),
      Chat.countDocuments(),
      Chat.aggregate([
        {
          $project: {
            messageCount: {
              $size: { $ifNull: ["$messages", []] }
            }
          }
        },
        {
          $group: {
            _id: null,
            totalMessages: { $sum: "$messageCount" }
          }
        }
      ])
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalChats,
        totalMessages: messageStats[0]?.totalMessages || 0
      }
    });

  } catch (error) {
    console.error("Admin Dashboard Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics"
    });
  }
};

module.exports = { getDashboardStats };
