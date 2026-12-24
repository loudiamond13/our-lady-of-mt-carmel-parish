using Microsoft.AspNetCore.Mvc;

// Made-up code that breaks the rules in SliceRuleTests, so each rule is seen to fail.
// Posts reaches into Post, and one name is the start of the other. Post is an area with two parts of its own.

namespace OLMCP.Server.Tests.Architecture.PlantedSlices
{
    // A controller outside any features folder, and in no slice of its own. Internal, so the app never serves it.
    internal sealed class PlantedController : ControllerBase;
}

namespace OLMCP.Server.Tests.Architecture.PlantedSlices.Post
{
    internal sealed class PlantedPost;

    // Shared code of an area must not reach into one of its parts.
    internal static class PlantedShortcut
    {
        public static object Draft() => new Publish.PlantedDraft();
    }
}

namespace OLMCP.Server.Tests.Architecture.PlantedSlices.Post.Publish
{
    // A part may use the shared code of its own area.
    internal sealed class PlantedDraft
    {
        public PlantedPost Post { get; } = new();
    }
}

namespace OLMCP.Server.Tests.Architecture.PlantedSlices.Post.Review
{
    // Parts beside each other stay apart.
    internal static class PlantedReview
    {
        public static object Draft() => new Publish.PlantedDraft();
    }
}

namespace OLMCP.Server.Tests.Architecture.PlantedSlices.Posts
{
    internal static class PlantedList
    {
        // Used inside the body only, as a handler would.
        public static async Task<string?> FirstAsync()
        {
            await Task.Yield();
            return new Post.PlantedPost().ToString();
        }
    }
}
