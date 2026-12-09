import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  idParamSchema,
  createJobBodySchema,
  updateJobBodySchema,
} from '../validators/requestSchemas.js';
import { getJobs, createJob, updateJob, deleteJob } from '../controllers/jobController.js';

const router = Router();

router.get('/', getJobs);
router.post('/', validate(createJobBodySchema, 'body'), createJob);
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateJobBodySchema, 'body'), updateJob);
router.delete('/:id', validate(idParamSchema, 'params'), deleteJob);

export default router;
