import { accountStorage } from '@/utils/accountStorage';
import { useEffect, useRef, useCallback } from 'react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Keys to sync from localStorage to database
const SYNC_KEYS = {
  'menopausa_symptom_history': 'symptom_history',
  'menopausa_mood_history': 'mood_history',
  'menopausa_checkin_count': 'checkin_count',
  'menopausa_weekly_challenge': 'weekly_challenge',
  'reprograme_completed': 'reprograme_completed',
  'menopausa_plano_3x3': 'plano_3x3',
  'nutriscan_history': 'nutriscan_history',
  'menopausa_first_visit_done': 'first_visit_done',
  'menopausa_last_visit': 'last_visit',
  'menopausa_last_result': 'questionnaire_results',
  'menopausa_user_plan': 'user_plan',
  'menopausa_liked_posts': 'liked_posts',
  'menopausa_user_posts': 'user_posts',
  'menopausa_symptom_tracking': 'symptom_tracking',
  'menopausa_user_points': 'points',
  'menopausa_unlocked_badges': 'unlocked_badges'
};

// Minimum time between syncs (5 minutes)
const SYNC_THROTTLE_MS = 300000;

// Collect all localStorage data for sync
const collectLocalData = () => {
  const data = {};
  
  for (const [localKey, apiKey] of Object.entries(SYNC_KEYS)) {
    const value = accountStorage.getItem(localKey);
    if (value) {
      try {
        if (localKey === 'menopausa_first_visit_done') {
          data[apiKey] = value === 'true';
        } else if (localKey === 'menopausa_checkin_count' || localKey === 'menopausa_user_points') {
          data[apiKey] = parseInt(value) || 0;
        } else {
          data[apiKey] = JSON.parse(value);
        }
      } catch {
        data[apiKey] = value;
      }
    }
  }
  
  return data;
};

export function useDataSync(user) {
  const syncInProgress = useRef(false);
  const lastSyncTime = useRef(0);
  const hasInitialized = useRef(false);
  const userId = user?.user_id || user?.id || null;

  // Sync data to backend with strict throttling
  const syncToBackend = useCallback(async (force = false) => {
    if (!userId) return;
    if (syncInProgress.current) return;
    
    const now = Date.now();
    const timeSinceLastSync = now - lastSyncTime.current;
    
    // Strict throttle - only sync every 5 minutes unless forced
    if (!force && timeSinceLastSync < SYNC_THROTTLE_MS) {
      return;
    }
    
    syncInProgress.current = true;
    
    try {
      const data = collectLocalData();
      
      if (Object.keys(data).length === 0) {
        syncInProgress.current = false;
        return;
      }
      
      const response = await fetch(`${API_URL}/api/auth/progress/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        lastSyncTime.current = now;
      }
    } catch (error) {
      // Silent fail - don't spam console
    } finally {
      syncInProgress.current = false;
    }
  }, [userId]);

  // Load data from backend - only once per session
  const loadFromBackend = useCallback(async () => {
    if (!userId || hasInitialized.current) return;
    
    hasInitialized.current = true;
    
    try {
      const response = await fetch(`${API_URL}/api/auth/progress/full`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        
        // Populate localStorage with backend data if local is empty
        for (const [localKey, apiKey] of Object.entries(SYNC_KEYS)) {
          const localValue = accountStorage.getItem(localKey);
          const backendValue = data[apiKey];
          
          if (!localValue && backendValue !== null && backendValue !== undefined) {
            if (typeof backendValue === 'boolean') {
              accountStorage.setItem(localKey, backendValue.toString());
            } else if (typeof backendValue === 'number') {
              accountStorage.setItem(localKey, backendValue.toString());
            } else if (typeof backendValue === 'object') {
              accountStorage.setItem(localKey, JSON.stringify(backendValue));
            } else {
              accountStorage.setItem(localKey, backendValue);
            }
          }
        }
      }
    } catch (error) {
      // Silent fail
    }
  }, [userId]);

  // Initial load - only once when user is available
  useEffect(() => {
    if (userId && !hasInitialized.current) {
      loadFromBackend();
    }
  }, [userId, loadFromBackend]);

  // Sync only on page unload (not on visibility change)
  useEffect(() => {
    if (!userId) return;
    
    const handleBeforeUnload = () => {
      const data = collectLocalData();
      if (Object.keys(data).length > 0) {
        // Use sendBeacon for reliable sync on unload
        try {
          navigator.sendBeacon(
            `${API_URL}/api/auth/progress/sync`,
            new Blob([JSON.stringify(data)], { type: 'application/json' })
          );
        } catch {
          // Ignore errors on unload
        }
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [userId]);

  // Removed: periodic sync (was causing too many requests)
  // Removed: visibility change sync (was causing too many requests)

  return {
    syncNow: () => syncToBackend(true),
    loadFromBackend
  };
}

export default useDataSync;
