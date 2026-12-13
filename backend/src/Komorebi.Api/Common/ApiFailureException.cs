namespace Komorebi.Api.Common;

public sealed class ApiFailureException(int status, string errorCode, string message) : Exception(message)
{
    public int Status { get; } = status;
    public string ErrorCode { get; } = errorCode;
}

internal sealed record ApiError(string ErrorCode, string Message, string RequestId)
{
    internal static Task WriteAsync(HttpContext context, int status, string code, string message)
    {
        context.Response.StatusCode = status;
        return context.Response.WriteAsJsonAsync(new ApiError(code, message, context.TraceIdentifier),
            cancellationToken: context.RequestAborted);
    }
}
