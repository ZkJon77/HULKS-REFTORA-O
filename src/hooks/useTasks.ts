import { useState, useEffect, useCallback } from 'react';
import { API_URL, MESSAGES } from '../utils/constants';
import type { Task, TaskFormData, UseTasksReturn } from '../types';

export function useTasks(): UseTasksReturn {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = (message: string, err?: unknown) => {
    setError(message);
    console.error(err);
  };

  const request = async <T>(
    url: string,
    options?: RequestInit
  ): Promise<T | null> => {
    try {
      const response = await fetch(url, options);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(errorData?.error || 'Request failed');
      }

      if (response.status === 204) {
        return null;
      }

      return response.json();
    } catch (err) {
      throw err;
    }
  };

  const fetchTasks = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const data = await request<Task[]>(API_URL);
      setTasks(data || []);
    } catch (err) {
      handleError(MESSAGES.ERROR_LOAD, err);
    } finally {
      setLoading(false);
    }
  }, []);

  const validateTask = (taskData: TaskFormData): boolean => {
    if (!taskData.title.trim()) {
      setError(MESSAGES.ERROR_EMPTY_TITLE);
      return false;
    }

    return true;
  };

  const createTask = async (
    taskData: TaskFormData
  ): Promise<boolean> => {
    if (!validateTask(taskData)) return false;

    setSubmitting(true);
    setError(null);

    try {
      await request(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...taskData,
          completed: false,
        }),
      });

      await fetchTasks();
      return true;
    } catch (err) {
      handleError(MESSAGES.ERROR_CREATE, err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const updateTask = async (
    id: number,
    taskData: TaskFormData
  ): Promise<boolean> => {
    if (!validateTask(taskData)) return false;

    setSubmitting(true);
    setError(null);

    try {
      await request(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      });

      await fetchTasks();
      return true;
    } catch (err) {
      handleError(MESSAGES.ERROR_UPDATE, err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTask = async (id: number): Promise<void> => {
    try {
      await request(`${API_URL}/${id}/toggle`, {
        method: 'PATCH',
      });

      await fetchTasks();
    } catch (err) {
      handleError(MESSAGES.ERROR_UPDATE, err);
    }
  };

  const deleteTask = async (id: number): Promise<void> => {
    try {
      await request(`${API_URL}/${id}`, {
        method: 'DELETE',
      });

      await fetchTasks();
    } catch (err) {
      handleError(MESSAGES.ERROR_DELETE, err);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    submitting,
    error,
    fetchTasks,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
  };
}