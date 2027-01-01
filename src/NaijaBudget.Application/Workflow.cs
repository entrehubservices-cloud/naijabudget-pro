using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using NaijaBudget.Contracts;
using NaijaBudget.Domain;

namespace NaijaBudget.Application;

public record Staff(string Name, string Role, string State);
public record Audit(string Actor, string Action, DateTimeOffset At, string Note);
public record Draft(Guid Id, string Hash, string Raw, string State, int Year, int Quarter, string Stage,
    string Project, string Agency, decimal Approved, decimal? Spent, decimal? Released,
    string Source, string Status, Audit[] Events)
{
    public const string Header = "state,year,quarter,stage,project,agency,annual_ngn,ytd_ngn,released_ngn,source";
    public static Draft Import(byte[] bytes, Staff actor)
    {
        if(actor.Role!="Steward") throw new UnauthorizedAccessException();
        if(bytes.Length is 0 or > 8192) throw new FormatException("Choose a CSV under 8 KiB.");
        string raw;
        try { raw=new UTF8Encoding(false,true).GetString(bytes); }
        catch(DecoderFallbackException) { throw new FormatException("Save the file as UTF-8."); }
        var rows=raw.TrimStart('\uFEFF').Replace("\r\n","\n").TrimEnd('\n').Split('\n');
        if(rows.Length!=2 || rows[0]!=Header)
            throw new FormatException("Use the template with the original headings and exactly one data row.");
        var f=rows[1].Split(',');
        if(f.Length!=10 || f[0]!="Demo State" || f[0]!=actor.State ||
           !Regex.IsMatch(f[1],"^20[0-9]{2}$") || !Regex.IsMatch(f[2],"^[1-4]$") ||
           f[3] is not ("Approved" or "Revised") ||
           new[]{4,5,9}.Any(i=>!Regex.IsMatch(f[i],@"^[A-Za-z][A-Za-z0-9 .()&/-]{1,89}$")))
            throw new FormatException("Check the demo jurisdiction, year, quarter, stage and plain-text labels. No quoted fields.");
        decimal? Money(int i) {
            if(i!=6 && f[i]=="") return null;
            if(!Regex.IsMatch(f[i],@"^(0|[1-9][0-9]{0,25})(\.[0-9]{1,2})?$") ||
                !decimal.TryParse(f[i], NumberStyles.AllowDecimalPoint,CultureInfo.InvariantCulture,out var n))
                throw new FormatException("Use non-negative NGN amounts with up to two decimal places. Only actuals and releases can be blank.");
            return n;
        }
        var d=new Draft(Guid.NewGuid(),Convert.ToHexString(SHA256.HashData(bytes)),raw,f[0],int.Parse(f[1]),int.Parse(f[2]),
            f[3],f[4],f[5],Money(6)!.Value,Money(7),Money(8),f[9],"Draft",
            [new(actor.Name,"Imported",DateTimeOffset.UtcNow,"CSV row 2")]);
        try { _=Fiscal.Percent(d.Spent,d.Approved); }
        catch(OverflowException) {throw new FormatException("Execution exceeds decimal range. Check amount scales.");}
        return d;
    }

    public Draft Decide(Staff actor,string command,string note)
    {
        var allowed=(Status,actor.Role,command) switch {
            ("Draft","Steward","Submit")=>actor.Name==Events[0].Actor,
            ("Submitted","Analyst","Approve" or "Return")=>actor.Name!=Events[0].Actor,
            ("Approved","Publisher","Publish" or "Return")=>Events.All(e=>e.Actor!=actor.Name),
            _=>false
        };
        if(!allowed || State!=actor.State) throw new UnauthorizedAccessException();
        if(note.Trim().Length is < 3 or > 400) throw new FormatException("Enter a review note of 3 to 400 characters.");
        string status=command switch {"Submit"=>"Submitted","Return"=>"Returned","Approve"=>"Approved",_=>"Published"};
        return this with {Status=status,Events=[..Events,new(actor.Name,command,DateTimeOffset.UtcNow,note.Trim())]};
    }

    public Release ProjectPublic() => Status=="Published"
        ? new(Id,State,Year,Quarter,Stage,Project,Agency,Approved,Spent,Released,
            Fiscal.Percent(Spent,Approved),Approved-Spent,Source,2,Events[^1].At)
        : throw new InvalidOperationException("This revision has not been published.");
}
