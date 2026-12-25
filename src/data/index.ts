import { localRepository } from './localRepository';
import type { Repository } from './repository';

/** The one place that decides where data lives. */
export const repository: Repository = localRepository;
