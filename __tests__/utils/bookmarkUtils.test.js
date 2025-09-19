import {
  getBookmarks,
  deleteBookmarkById,
  toggleBookmark,
  isBookmarked,
} from "../../utils/bookmarkUtils";
import supabase from "../../hooks/useSupabase";

const mockUser = { id: "user123" };
const mockBookmarks = [
  {
    id: "1",
    user_id: "user123",
    question: "What is React?",
    answer: "A JavaScript library",
  },
  {
    id: "2",
    user_id: "user123",
    question: "What is Jest?",
    answer: "A testing framework",
  },
];
const newBookmark = {
  question: "What is Supabase?",
  answer: "An open source Firebase alternative",
};

// Global mocks
const mockSelect = jest.fn();
const mockInsert = jest.fn();
const mockDelete = jest.fn();
const mockFrom = jest.fn();

jest.mock("../../hooks/useSupabase", () => {
  return {
    __esModule: true,
    default: {
      auth: {
        getUser: jest.fn(),
      },
      from: jest.fn(),
    },
  };
});

describe("Bookmarks Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    supabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    // Chainable mocks
    mockSelect.mockReset().mockReturnValue({
      eq: jest.fn(() => ({
        data: mockBookmarks,
        error: null,
      })),
    });

    mockInsert.mockReset().mockReturnValue({ error: null });
    mockDelete.mockReset().mockReturnValue({
      eq: jest.fn(() => ({ error: null })),
    });

    mockFrom.mockReset().mockImplementation(() => ({
      select: mockSelect,
      insert: mockInsert,
      delete: mockDelete,
    }));

    supabase.from.mockImplementation(mockFrom);
  });

  describe("getBookmarks()", () => {
    it("returns bookmarks for current user", async () => {
      const result = await getBookmarks();
      expect(result).toEqual(mockBookmarks);
      expect(supabase.from).toHaveBeenCalledWith("bookmarks");
      expect(mockSelect).toHaveBeenCalledWith("*");
    });

    it("throws error when user not authenticated", async () => {
      supabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error("Not authenticated"),
      });
      await expect(getBookmarks()).rejects.toThrow("Not authenticated");
    });

    it("throws error when query fails", async () => {
      mockSelect.mockReturnValueOnce({
        eq: jest.fn(() => ({
          data: null,
          error: new Error("Query failed"),
        })),
      });
      await expect(getBookmarks()).rejects.toThrow("Query failed");
    });
  });

  describe("deleteBookmarkById()", () => {
    it("deletes a bookmark successfully", async () => {
      await deleteBookmarkById("1");
      expect(supabase.from).toHaveBeenCalledWith("bookmarks");
      expect(mockDelete).toHaveBeenCalled();
    });

    it("throws error when deletion fails", async () => {
      mockDelete.mockReturnValueOnce({
        eq: jest.fn(() => ({
          error: new Error("Deletion failed"),
        })),
      });

      await expect(deleteBookmarkById("1")).rejects.toThrow("Deletion failed");
    });
  });

  describe("toggleBookmark()", () => {
    it("adds new bookmark when not exists", async () => {
      supabase.from.mockImplementationOnce(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValueOnce({
                data: null,
                error: { code: "PGRST116", message: "No rows found" },
              }),
            })),
          })),
        })),
        insert: mockInsert,
      }));

      const result = await toggleBookmark(newBookmark);
      expect(result).toBe("added");
      expect(mockInsert).toHaveBeenCalledWith([
        { ...newBookmark, user_id: mockUser.id },
      ]);
    });

    it("removes existing bookmark", async () => {
      supabase.from.mockImplementationOnce(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValueOnce({
                data: { id: "3" },
                error: null,
              }),
            })),
          })),
        })),
        delete: mockDelete,
      }));

      const result = await toggleBookmark(newBookmark);
      expect(result).toBe("removed");
      expect(mockDelete).toHaveBeenCalled();
      expect(mockDelete().eq).toHaveBeenCalledWith("id", "3");
    });

    it("throws error when user not authenticated", async () => {
      supabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error("Auth error"),
      });
      await expect(toggleBookmark(newBookmark)).rejects.toThrow("Auth error");
    });

    it("throws error when bookmark check fails", async () => {
      supabase.from.mockImplementationOnce(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest
                .fn()
                .mockRejectedValueOnce(new Error("Check failed")),
            })),
          })),
        })),
      }));

      await expect(toggleBookmark(newBookmark)).rejects.toThrow("Check failed");
    });
  });

  describe("isBookmarked()", () => {
    it("returns true when question is bookmarked", () => {
      expect(isBookmarked(mockBookmarks, "What is React?")).toBe(true);
    });

    it("returns false when question is not bookmarked", () => {
      expect(isBookmarked(mockBookmarks, "What is Angular?")).toBe(false);
    });

    it("returns false for empty bookmarks array", () => {
      expect(isBookmarked([], "What is React?")).toBe(false);
    });
  });
});
