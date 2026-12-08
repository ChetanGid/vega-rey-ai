import { create } from 'zustand';

import { projectRepo } from '@/db/repositories/projectRepo';
import type { Project } from '@/features/chat/types';
import { createId } from '@/lib/id';
import { logger } from '@/lib/logger';

type ProjectState = {
  projects: Project[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  /** Creates an empty project and returns it, so the caller can navigate to it. */
  create: (name?: string) => Project;
  update: (id: string, patch: Partial<Pick<Project, 'name' | 'instructions'>>) => void;
  remove: (id: string) => Promise<void>;
};

const byRecent = (projects: Project[]) =>
  [...projects].sort((a, b) => b.updatedAt - a.updatedAt);

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  hydrated: false,

  async hydrate() {
    try {
      set({ projects: byRecent(await projectRepo.list()), hydrated: true });
    } catch (error) {
      logger.error('project hydrate failed', error);
      set({ hydrated: true });
    }
  },

  create(name = 'Untitled project') {
    const now = Date.now();
    const project: Project = {
      id: createId('prj'),
      name,
      instructions: '',
      createdAt: now,
      updatedAt: now,
    };
    set((state) => ({ projects: [project, ...state.projects] }));
    void projectRepo.upsert(project).catch((e) => logger.error('project save failed', e));
    return project;
  },

  update(id, patch) {
    set((state) => ({
      projects: byRecent(
        state.projects.map((project) =>
          project.id === id ? { ...project, ...patch, updatedAt: Date.now() } : project
        )
      ),
    }));
    const updated = get().projects.find((project) => project.id === id);
    if (updated) void projectRepo.upsert(updated).catch(() => {});
  },

  /**
   * Removes the project and nothing else. Its chats stay — `project_id` is
   * declared ON DELETE SET NULL, so they return to Recents unfiled. The store
   * copy of those threads is corrected in the caller, because threadStore owns
   * them.
   */
  async remove(id) {
    set((state) => ({ projects: state.projects.filter((project) => project.id !== id) }));
    await projectRepo.remove(id).catch((e) => logger.error('project delete failed', e));
  },
}));

/** Instructions for a thread's project, or '' when it has none. */
export function instructionsForProject(projectId: string | null): string {
  if (!projectId) return '';
  const project = useProjectStore.getState().projects.find((p) => p.id === projectId);
  return project?.instructions.trim() ?? '';
}

/** The project's name as it stands, for recording alongside a request. */
export function projectNameOf(projectId: string | null): string | null {
  if (!projectId) return null;
  return useProjectStore.getState().projects.find((p) => p.id === projectId)?.name ?? null;
}

const NO_THREADS_PROJECT: Project | undefined = undefined;

export const selectProject = (id: string | null) => (state: ProjectState) =>
  id === null ? NO_THREADS_PROJECT : state.projects.find((project) => project.id === id);
