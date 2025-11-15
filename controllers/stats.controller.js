import Event from '../models/Event.js';

/**
 * Service 3: Reporting API Controller
 * Retrieves aggregated statistics from the database
 */
export const getStats = async (req, res) => {
  try {
    const { site_id, date } = req.query;

    // Validate required parameter
    if (!site_id) {
      return res.status(400).json({
        success: false,
        message: 'site_id is required',
      });
    }

    // Validate date format if provided (YYYY-MM-DD)
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'date must be in YYYY-MM-DD format',
      });
    }

    // Build match query
    const matchQuery = {
      site_id,
      event_type: 'page_view',
    };

    // Add date filter if provided
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      
      matchQuery.timestamp = {
        $gte: startDate,
        $lte: endDate,
      };
    }

    // Aggregate pipeline for top paths
    const topPathsPipeline = [
      { $match: matchQuery },
      {
        $group: {
          _id: '$path',
          views: { $sum: 1 },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          path: '$_id',
          views: 1,
        },
      },
    ];

    // Aggregate pipeline for totals
    const totalsPipeline = [
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          total_views: { $sum: 1 },
          unique_users: { $addToSet: '$user_id' },
        },
      },
      {
        $project: {
          _id: 0,
          total_views: 1,
          unique_users: {
            $size: {
              $filter: {
                input: '$unique_users',
                as: 'user',
                cond: { $ne: ['$$user', null] }
              }
            }
          },
        },
      },
    ];

    // Execute both aggregations in parallel
    const [topPathsResult, totalsResult] = await Promise.all([
      Event.aggregate(topPathsPipeline),
      Event.aggregate(totalsPipeline),
    ]);

    // Extract results
    const totalViews = totalsResult.length > 0 ? totalsResult[0].total_views : 0;
    const uniqueUsers = totalsResult.length > 0 ? totalsResult[0].unique_users : 0;
    const topPaths = topPathsResult.map(item => ({
      path: item.path,
      views: item.views,
    }));

    return res.status(200).json({
      site_id,
      date: date || null,
      total_views: totalViews,
      unique_users: uniqueUsers,
      top_paths: topPaths,
    });
  } catch (error) {
    console.error('Error retrieving stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};
