-- ILMU Mentor knowledge base table for Supabase pgvector.
-- Run in the Supabase SQL editor, then set VECTOR_STORE=supabase and
-- SUPABASE_URL / SUPABASE_SERVICE_KEY in .env. The backend upserts the
-- knowledge-base chunks automatically on startup.

create extension if not exists vector;

create table if not exists ilmu_mentor_kb (
  chunk_id   text primary key,
  source_doc text not null,
  concept    text not null,
  title      text not null,
  content    text not null,
  embedding  vector(1536) not null  -- dimension must match EMBEDDING_MODEL
);

create index if not exists ilmu_mentor_kb_embedding_idx
  on ilmu_mentor_kb using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- Similarity search function called by the backend via RPC.
create or replace function match_ilmu_mentor_kb(
  query_embedding vector,
  match_count int default 4
)
returns table (
  chunk_id text,
  source_doc text,
  concept text,
  title text,
  content text,
  similarity float
)
language sql stable
as $$
  select kb.chunk_id, kb.source_doc, kb.concept, kb.title, kb.content,
         1 - (kb.embedding <=> query_embedding) as similarity
  from ilmu_mentor_kb kb
  order by kb.embedding <=> query_embedding
  limit match_count;
$$;
