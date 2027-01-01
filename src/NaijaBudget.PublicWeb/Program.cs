using System.Text.Json;
using Npgsql;
using NaijaBudget.Contracts;

var b=WebApplication.CreateBuilder(args);
b.Services.AddRazorPages();
var conn=new NpgsqlConnectionStringBuilder(b.Configuration["READER_DB"]??throw new Exception("Set READER_DB"));
if(conn.Username!="nb_reader")throw new Exception("Only the publication reader is permitted");
b.Services.AddSingleton(NpgsqlDataSource.Create(conn.ConnectionString));
b.Services.AddSingleton<Feed>();
var app=b.Build();
app.Use(async(ctx,next)=>{
    ctx.Response.Headers["Content-Security-Policy"]="default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
    ctx.Response.Headers["X-Content-Type-Options"]="nosniff";
    ctx.Response.Headers["X-Robots-Tag"]="noindex";
    try {await next();}
    catch(NpgsqlException) when(!ctx.Response.HasStarted){
        ctx.Response.StatusCode=503;
        await ctx.Response.WriteAsync("Published data is unavailable. Please try again later.");
    }
});
app.UseStaticFiles();
app.MapGet("/health",()=>Results.Ok());
app.MapGet("/ready",async(Feed feed)=>{await feed.Read();return Results.Ok();});
app.MapGet("/api/v1/public/releases",(Feed feed)=>feed.Read());
app.MapGet("/api/v1/public/releases/{id:guid}",async(Feed feed,Guid id)=>
    (await feed.Read(id)).FirstOrDefault() is {} r ? Results.Ok(r):Results.NotFound());
app.MapGet("/download/{id:guid}",async(Feed feed,Guid id)=>{
    if((await feed.Read(id)).FirstOrDefault() is not {} r)return Results.NotFound();
    var csv="release,state,year,quarter,stage,project,agency,annual_ngn,ytd_ngn,released_ngn,execution_pct,remaining_ngn,source,row,published_utc\r\n"+
        FormattableString.Invariant($"{r.Id},{r.State},{r.Year},{r.Quarter},{r.Stage},{r.Project},{r.Agency},{r.Approved},{r.Spent},{r.Released},{r.Execution},{r.Remaining},{r.Source},{r.Row},{r.Published:O}\r\n");
    return Results.File(System.Text.Encoding.UTF8.GetBytes(csv),"text/csv",$"demo-{id}.csv");
});
app.MapRazorPages();
app.Run();

public class Feed(NpgsqlDataSource db){
 public async Task<List<Release>> Read(Guid? id=null){
    await using var cmd=db.CreateCommand("SELECT body::text FROM published.release "+(id.HasValue?"WHERE id=$1 ":"")+"ORDER BY published DESC LIMIT 100");
    if(id.HasValue)cmd.Parameters.AddWithValue(id.Value);
    await using var rows=await cmd.ExecuteReaderAsync();
    List<Release> result=[];
    while(await rows.ReadAsync())result.Add(JsonSerializer.Deserialize<Release>(rows.GetString(0))!);
    return result;
 }
}
