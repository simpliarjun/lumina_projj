import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock focus-trap-react in jsdom test environment since jsdom has no layout engine
vi.mock('focus-trap-react', () => ({
  default: ({ children }) => children,
}));
