/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

type Listener = () => void;

export interface LocalStore<T> {
  get: () => T[];
  set: (data: T[]) => void;
  update: (updater: (data: T[]) => T[]) => void;
  subscribe: (listener: Listener) => () => void;
}

export function createMemoryStore<T>(initialData: T[]): LocalStore<T> {
  let data: T[] = [...initialData];
  const listeners: Set<Listener> = new Set();

  const notifyListeners = () => {
    listeners.forEach((listener) => {
      try {
        listener();
      } catch (e) {
        console.error(`Error invoking listener:`, e);
      }
    });
  };

  return {
    get: () => data,
    set: (newData: T[]) => {
      data = newData;
      notifyListeners();
    },
    update: (updater: (d: T[]) => T[]) => {
      data = updater(data);
      notifyListeners();
    },
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

export function createLocalStore<T>(key: string, initialData: T[]): LocalStore<T> {
  let cachedData: T[] | null = null;
  const listeners: Set<Listener> = new Set();

  const notifyListeners = () => {
    listeners.forEach((listener) => {
      try {
        listener();
      } catch (e) {
        console.error(`Error invoking listener for store ${key}:`, e);
      }
    });
  };

  const loadFromStorage = (): T[] => {
    if (typeof window === 'undefined') {
      return [...initialData];
    }

    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        localStorage.setItem(key, JSON.stringify(initialData));
        return [...initialData];
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // We do not check for length > 0 here to allow empty stores
        return parsed;
      }
      localStorage.setItem(key, JSON.stringify(initialData));
      return [...initialData];
    } catch (err) {
      console.error(`Failed to load ${key} from localStorage:`, err);
      return [...initialData];
    }
  };

  const saveToStorage = (data: T[]) => {
    cachedData = [...data];
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (err) {
        console.error(`Failed to save ${key} to localStorage:`, err);
      }
    }
    notifyListeners();
  };

  const get = (): T[] => {
    if (!cachedData) {
      cachedData = loadFromStorage();
    }
    return [...cachedData];
  };

  const set = (data: T[]) => {
    saveToStorage(data);
  };

  const update = (updater: (data: T[]) => T[]) => {
    const currentData = get();
    const newData = updater(currentData);
    saveToStorage(newData);
  };

  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return { get, set, update, subscribe };
}

export interface LocalObjectStore<T> {
  get: () => T;
  set: (data: T) => void;
  update: (updater: (data: T) => T) => void;
  subscribe: (listener: Listener) => () => void;
}

export function createLocalObjectStore<T>(key: string, initialData: T): LocalObjectStore<T> {
  let cachedData: T | null = null;
  const listeners: Set<Listener> = new Set();

  const notifyListeners = () => {
    listeners.forEach((listener) => {
      try {
        listener();
      } catch (e) {
        console.error(`Error invoking listener for store ${key}:`, e);
      }
    });
  };

  const loadFromStorage = (): T => {
    if (typeof window === 'undefined') {
      return { ...initialData };
    }

    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        localStorage.setItem(key, JSON.stringify(initialData));
        return { ...initialData };
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
      localStorage.setItem(key, JSON.stringify(initialData));
      return { ...initialData };
    } catch (err) {
      console.error(`Failed to load ${key} from localStorage:`, err);
      return { ...initialData };
    }
  };

  const saveToStorage = (data: T) => {
    cachedData = { ...data };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (err) {
        console.error(`Failed to save ${key} to localStorage:`, err);
      }
    }
    notifyListeners();
  };

  const get = (): T => {
    if (!cachedData) {
      cachedData = loadFromStorage();
    }
    return { ...cachedData };
  };

  const set = (data: T) => {
    saveToStorage(data);
  };

  const update = (updater: (data: T) => T) => {
    const currentData = get();
    const newData = updater(currentData);
    saveToStorage(newData);
  };

  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return { get, set, update, subscribe };
}
