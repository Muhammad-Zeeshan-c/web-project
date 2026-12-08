import { asyncHandler } from '../utils/asyncHandler.js';
import { getUserHistory } from '../services/historyService.js';

export const getHistory = asyncHandler(async (req, res) => {
  const data = await getUserHistory({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
    type: req.query.type,
  });

  res.json({
    success: true,
    data,
  });
});
