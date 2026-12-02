const JOB_STATUS = {
  open: { label: 'Open', tone: 'open' },
  filled: { label: 'Filled', tone: 'filled' },
  in_progress: { label: 'In progress', tone: 'progress' },
  completed: { label: 'Completed', tone: 'done' },
  cancelled: { label: 'Cancelled', tone: 'cancelled' },
}

const APPLICATION_STATUS = {
  pending: { label: 'Waiting', tone: 'filled' },
  accepted: { label: 'Accepted', tone: 'open' },
  rejected: { label: 'Not selected', tone: 'cancelled' },
  withdrawn: { label: 'Withdrawn', tone: 'done' },
}

export function jobStatus(status) {
  return JOB_STATUS[status] ?? { label: status, tone: 'open' }
}

export function applicationStatus(status) {
  return APPLICATION_STATUS[status] ?? { label: status, tone: 'done' }
}