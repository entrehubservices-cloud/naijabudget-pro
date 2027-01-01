namespace NaijaBudget.Contracts;

// Only allowlisted, published, fictional fields cross into the reader application.
public record Release(Guid Id, string State, int Year, int Quarter, string Stage, string Project,
    string Agency, decimal Approved, decimal? Spent, decimal? Released, decimal? Execution,
    decimal? Remaining, string Source, int Row, DateTimeOffset Published);
