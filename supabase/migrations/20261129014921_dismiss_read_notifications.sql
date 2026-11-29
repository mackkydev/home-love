alter table public.notification_reads add column if not exists dismissed_at timestamptz;
comment on column public.notification_reads.dismissed_at is 'Dismissed from the user inbox; retain the read marker so the occurrence cannot reappear as unread.';
