
CREATE TABLE IF NOT EXISTS public.saved_stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    genre TEXT NOT NULL CHECK (
        genre IN ('Fantasy', 'Mystery', 'Adventure', 'Romance')
    ),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_stories_user_created
ON public.saved_stories (user_id, created_at DESC);

ALTER TABLE public.saved_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own stories"
ON public.saved_stories;

CREATE POLICY "Users can view their own stories"
ON public.saved_stories
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can save their own stories"
ON public.saved_stories;

CREATE POLICY "Users can save their own stories"
ON public.saved_stories
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own stories"
ON public.saved_stories;

CREATE POLICY "Users can update their own stories"
ON public.saved_stories
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own stories"
ON public.saved_stories;

CREATE POLICY "Users can delete their own stories"
ON public.saved_stories
FOR DELETE
USING (auth.uid() = user_id);
