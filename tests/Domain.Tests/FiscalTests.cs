using Xunit;
using NaijaBudget.Domain;
using NaijaBudget.Application;
using System.Text;
public class FiscalTests{
 static Staff author=new("a","Steward","Demo State"),review=new("b","Analyst","Demo State"),publish=new("c","Publisher","Demo State");
 static Draft Read(string values="100000000,40000000,")=>Draft.Import(Encoding.UTF8.GetBytes(Draft.Header+"\nDemo State,2026,3,Revised,Clinic,Health,"+values+",Paper"),author);
 [Fact]public void Flow(){var q=new Period("2026",3,true,40);var p=new Period("2026",2,true,25);Assert.Equal(15,Fiscal.Flow(q,p));Assert.Null(Fiscal.Flow(q,p with{Lineage="other"}));Assert.Null(Fiscal.Flow(q,p with{Cumulative=false}));}
 [Fact]public void Unknown(){Assert.Null(Fiscal.Percent(10,0));Assert.Null(Fiscal.Percent(null,10));Assert.Equal(0,Fiscal.Percent(0,10));Assert.Null(Read().Released);Assert.Equal(0,Read("10,0,0").Released);}
 [Fact]public void Release(){var d=Read();Assert.Throws<InvalidOperationException>(()=>d.ProjectPublic());var r=d.Decide(author,"Submit","test").Decide(review,"Approve","fine").Decide(publish,"Publish","yes").ProjectPublic();Assert.Equal(40,r.Execution);Assert.Equal(60000000,r.Remaining);}
 [Fact]public void Roles(){var d=Read().Decide(author,"Submit","test");foreach(var s in new[]{review with{Name="a"},review with{State="Other"},publish,author})Assert.Throws<UnauthorizedAccessException>(()=>d.Decide(s,"Approve","yes"));}
 [Theory][InlineData("12.345,0,0")][InlineData("-1,0,0")][InlineData("10,=1,0")][InlineData("10,2e3,0")][InlineData("10,1,0\nextra")]public void Invalid(string values)=>Assert.Throws<FormatException>(()=>Read(values));
 [Fact]public void Precision()=>Assert.Equal(12345678901234567890123456.78m,Read("12345678901234567890123456.78,0,0").Approved);
}
