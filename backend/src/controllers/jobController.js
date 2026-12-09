import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listJobsForUser,
  createJobForUser,
  updateJobForUser,
  deleteJobForUser,
} from '../services/jobService.js';

export const getJobs = asyncHandler(async (req, res) => {
  const data = await listJobsForUser(req.user.id);
  res.json({ success: true, data });
});

export const createJob = asyncHandler(async (req, res) => {
  const job = await createJobForUser(req.user.id, req.body);
  res.status(201).json({ success: true, data: { job } });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await updateJobForUser(req.user.id, req.params.id, req.body);
  res.json({ success: true, data: { job } });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const data = await deleteJobForUser(req.user.id, req.params.id);
  res.json({ success: true, data });
});
