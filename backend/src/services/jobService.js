import { JobApplication, JOB_STATUSES, WORK_MODES } from '../models/JobApplication.js';
import { ApiError } from '../utils/ApiError.js';

const serializeJob = (doc) => ({
  id: doc._id.toString(),
  company: doc.company,
  position: doc.position,
  location: doc.location,
  workMode: doc.workMode,
  status: doc.status,
  dateApplied: doc.dateApplied,
  salary: doc.salary,
  note: doc.note,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

export const listJobsForUser = async (userId) => {
  const docs = await JobApplication.find({ userId })
    .sort({ dateApplied: -1, createdAt: -1 })
    .lean();

  const statusCounts = Object.fromEntries(JOB_STATUSES.map((s) => [s, 0]));
  const workModeCounts = Object.fromEntries(WORK_MODES.map((m) => [m, 0]));

  for (const d of docs) {
    if (statusCounts[d.status] !== undefined) statusCounts[d.status] += 1;
    if (workModeCounts[d.workMode] !== undefined) workModeCounts[d.workMode] += 1;
  }

  return {
    jobs: docs.map(serializeJob),
    analytics: {
      total: docs.length,
      byStatus: statusCounts,
      byWorkMode: workModeCounts,
    },
  };
};

export const createJobForUser = async (userId, payload) => {
  const doc = await JobApplication.create({
    userId,
    company: payload.company,
    position: payload.position,
    location: payload.location || '',
    workMode: payload.workMode || 'onsite',
    status: payload.status || 'applied',
    dateApplied: payload.dateApplied || new Date(),
    salary: payload.salary || '',
    note: payload.note || '',
  });

  return serializeJob(doc.toObject());
};

export const updateJobForUser = async (userId, jobId, payload) => {
  const allowed = {};
  const fields = ['company', 'position', 'location', 'workMode', 'status', 'dateApplied', 'salary', 'note'];
  for (const f of fields) {
    if (payload[f] !== undefined) allowed[f] = payload[f];
  }

  const updated = await JobApplication.findOneAndUpdate(
    { _id: jobId, userId },
    { $set: allowed },
    { new: true }
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'Job application not found');
  }

  return serializeJob(updated);
};

export const deleteJobForUser = async (userId, jobId) => {
  const deleted = await JobApplication.findOneAndDelete({ _id: jobId, userId }).lean();
  if (!deleted) {
    throw new ApiError(404, 'Job application not found');
  }
  return { id: jobId, deleted: true };
};
