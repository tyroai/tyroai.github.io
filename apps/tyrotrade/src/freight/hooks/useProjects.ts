import { useRealProjects } from "./useRealProjects"
import type { Project } from "@/freight/lib/dataverse/entities"

export interface UseProjectsResult {
  projects: Project[]
  isEmpty: boolean
  fetchedAt: string | null
}

export function useProjects(): UseProjectsResult {
  const real = useRealProjects()
  return {
    projects: real.projects,
    isEmpty: real.isEmpty,
    fetchedAt: real.fetchedAt.projects,
  }
}
