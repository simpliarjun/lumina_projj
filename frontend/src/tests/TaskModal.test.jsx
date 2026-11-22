import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TaskModal from '../components/TaskModal';

describe('TaskModal Component', () => {
  it('does not render when isOpen is false', () => {
    const { container } = render(
      <TaskModal isOpen={false} onClose={vi.fn()} onSave={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('correctly saves null recurrence_rule when recurrence is empty or unset', () => {
    const onSaveMock = vi.fn();
    const onCloseMock = vi.fn();

    render(
      <TaskModal
        isOpen={true}
        onClose={onCloseMock}
        onSave={onSaveMock}
        defaultStatus="inbox"
      />
    );

    const titleInput = screen.getByLabelText(/title/i);
    fireEvent.change(titleInput, { target: { value: 'Draft sovereign protocol' } });

    const submitBtn = screen.getByRole('button', { name: /save thought/i });
    fireEvent.click(submitBtn);

    expect(onSaveMock).toHaveBeenCalledTimes(1);
    const savedData = onSaveMock.mock.calls[0][0];

    // Verify bug fix: recurrence_rule must be null when recurrence is empty
    expect(savedData.recurrence_rule).toBeNull();
    expect(savedData.title).toBe('Draft sovereign protocol');
    expect(savedData.status).toBe('inbox');
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });
});
