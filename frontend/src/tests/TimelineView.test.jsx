import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import TimelineView from '../views/TimelineView';

describe('TimelineView Component', () => {
  it('renders empty day fallback state when no tasks are scheduled', () => {
    render(
      <TimelineView
        tasks={[]}
        onToggleComplete={vi.fn()}
        onDeleteTask={vi.fn()}
        onOpenSubtasks={vi.fn()}
        onPrioritize={vi.fn()}
      />
    );

    // Verify empty day fallback text is present
    expect(screen.getByText('No Scheduled Tasks')).toBeInTheDocument();
    expect(screen.getByText(/Your schedule for this day is clear/i)).toBeInTheDocument();
  });

  it('renders scheduled tasks when tasks match the selected day', () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const mockTasks = [
      {
        id: 101,
        title: 'Review System Metrics',
        status: 'scheduled',
        scheduled_date: todayStr,
        start_time: '14:00',
        duration_minutes: 60,
        energy_points: 3,
        color: '#0071E3',
        icon: 'target',
        is_restorative: 0,
        subtasks: []
      }
    ];

    render(
      <TimelineView
        tasks={mockTasks}
        onToggleComplete={vi.fn()}
        onDeleteTask={vi.fn()}
        onOpenSubtasks={vi.fn()}
        onPrioritize={vi.fn()}
        selectedDate={todayStr}
      />
    );

    expect(screen.getByText('Review System Metrics')).toBeInTheDocument();
    expect(screen.queryByText('No Scheduled Tasks')).not.toBeInTheDocument();
  });
});
