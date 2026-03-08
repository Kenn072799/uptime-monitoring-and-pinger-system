namespace UptimeMonitor.API.DTOs;

// Auth
public record LoginRequest(string Email, string Password);
public record RegisterRequest(string Email, string Password, string Role = "Developer");
public record AuthResponse(string Token, string Email, string Role);

// Services
public record CreateServiceRequest(
    string Name,
    string Url,
    int PingIntervalMinutes,
    string Environment,
    string Method,
    int? GroupId,
    bool AutoWakeEnabled,
    List<int>? TagIds
);

public record UpdateServiceRequest(
    string Name,
    string Url,
    int PingIntervalMinutes,
    string Environment,
    string Method,
    int? GroupId,
    bool AutoWakeEnabled,
    List<int>? TagIds
);

public record ServiceResponse(
    int Id,
    string Name,
    string Url,
    int PingIntervalMinutes,
    string Environment,
    string Method,
    string Status,
    bool AutoWakeEnabled,
    DateTime CreatedAt,
    DateTime? LastCheckedAt,
    double UptimePercentage,
    double? AverageResponseTimeMs,
    int? GroupId,
    string? GroupName,
    List<string> Tags,
    int OwnerId,
    string OwnerEmail
);

// Dashboard
public record DashboardResponse(
    int TotalServices,
    int OnlineServices,
    int OfflineServices,
    double AverageResponseTimeMs,
    List<ServiceResponse> Services
);

// Logs
public record LogResponse(
    int Id,
    int ServiceId,
    int? StatusCode,
    double ResponseTimeMs,
    bool IsSuccess,
    string? ErrorMessage,
    DateTime CheckedAt
);

// Groups and Tags
public record CreateGroupRequest(string Name);
public record GroupResponse(int Id, string Name, int ServiceCount);

public record CreateTagRequest(string Name);
public record TagResponse(int Id, string Name);

// Teams
public record CreateTeamRequest(string Name);
public record TeamResponse(int Id, string Name, int MemberCount, DateTime CreatedAt);
public record TeamMemberResponse(int Id, string Email, string Role);
public record TeamDetailResponse(int Id, string Name, List<TeamMemberResponse> Members, DateTime CreatedAt);
public record AddMemberRequest(int UserId);
public record SearchUserResponse(int Id, string Email, string Role, int? TeamId, string? TeamName);

// Users (Admin)
public record UserResponse(int Id, string Email, string Role, DateTime CreatedAt, int? TeamId, string? TeamName);
public record ChangeRoleRequest(string Role);
public record AssignTeamRequest(int? TeamId);
