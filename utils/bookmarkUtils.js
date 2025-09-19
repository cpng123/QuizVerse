import supabase from '../hooks/useSupabase';

// Retrieves all bookmarks for the currently authenticated user.
export const getBookmarks = async () => {
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError;
  // Fetch user's bookmarks
  const { data, error } = await supabase
    .from('bookmarks')
    .select('*')
    .eq('user_id', user.id);
  if (error) throw error;
  return data;
};

// Deletes a bookmark entry by its unique Supabase record ID.
export const deleteBookmarkById = async (id) => {
  const { error } = await supabase.from('bookmarks').delete().eq('id', id);
  if (error) throw error;
};

// Toggles a bookmark: adds it if it doesn't exist, removes it if it does.
export const toggleBookmark = async (bookmarkData) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError;

  // Check if this question is already bookmarked
  const { data: existing, error: findError } = await supabase
    .from('bookmarks')
    .select('id')
    .eq('user_id', user.id)
    .eq('question', bookmarkData.question)
    .single();
  if (findError && findError.code !== 'PGRST116') throw findError;
  if (existing) {
    // Bookmark exists → remove it
    const { error: deleteError } = await supabase
      .from('bookmarks')
      .delete()
      .eq('id', existing.id);
    if (deleteError) throw deleteError;
    return 'removed';
  } else {
    // Bookmark doesn't exist → insert new one
    const { error: insertError } = await supabase
      .from('bookmarks')
      .insert([{ ...bookmarkData, user_id: user.id }]);
    if (insertError) throw insertError;
    return 'added';
  }
};

export const isBookmarked = (bookmarks, question) =>
  bookmarks.some((q) => q.question === question);