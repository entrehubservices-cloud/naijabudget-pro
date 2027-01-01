namespace NaijaBudget.Domain;

public static class Fiscal
{
    public static decimal? Percent(decimal? value, decimal? basis) =>
        basis > 0 && value.HasValue ? decimal.Round(value.Value / basis.Value * 100m, 2, MidpointRounding.AwayFromZero) : null;
    public static decimal? Flow(Period current, Period prior) =>
        current.Quarter == prior.Quarter + 1 && current.Lineage == prior.Lineage &&
        current.Cumulative && prior.Cumulative ? current.Value - prior.Value : null;
}
public record Period(string Lineage, int Quarter, bool Cumulative, decimal? Value);
