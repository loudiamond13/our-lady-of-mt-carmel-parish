using Microsoft.AspNetCore.Mvc;

// Made-up code that breaks the rules in SliceRuleTests, so each rule is seen to fail.
// Posts reaches into Post, and one name is the start of the other.

namespace OLMCP.Server.Tests.Architecture.PlantedSlices
{
    // A controller outside any features folder. Internal, so the app never serves it.
    internal sealed class PlantedController : ControllerBase;
}

namespace OLMCP.Server.Tests.Architecture.PlantedSlices.Post
{
    internal sealed class PlantedPost;
}

namespace OLMCP.Server.Tests.Architecture.PlantedSlices.Post.Publish
{
    internal sealed class PlantedDraft;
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
