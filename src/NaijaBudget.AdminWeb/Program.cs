using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.RateLimiting;
using System.Text.Json;
using NaijaBudget.Infrastructure;
using NaijaBudget.Application;
using Npgsql;
using OtpNet;

if(args is ["invite",var folder]){
    Directory.CreateDirectory(folder);
    var users=new List<Invite>();
    foreach(var role in new[]{"Steward","Analyst","Publisher","Auditor"}){
        var staff=new Staff(role.ToLowerInvariant(),role,"Demo State");
        var password=Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(18));
        var secret=Base32Encoding.ToString(KeyGeneration.GenerateRandomKey(20));
        users.Add(new(staff,new PasswordHasher<Staff>().HashPassword(staff,password),secret));
        using var f=new StreamWriter(File.Open(Path.Combine(folder,role+".txt"),FileMode.CreateNew));
        f.WriteLine(staff.Name);f.WriteLine(password);f.WriteLine(secret);
    }
    File.WriteAllText(Path.Combine(folder,"invites.json"),JsonSerializer.Serialize(users));
    return;
}
var b=WebApplication.CreateBuilder(args);
var usersJson=b.Configuration["STAFF_INVITES"]??throw new Exception("Staff invites missing");
var invites=JsonSerializer.Deserialize<Invite[]>(usersJson)!.ToDictionary(i=>i.User.Name);
b.Services.AddSingleton(invites);
var db=new NpgsqlConnectionStringBuilder(b.Configuration["STAFF_DB"]??throw new Exception("STAFF_DB missing"));
if(db.Username!="nb_staff")throw new Exception("Wrong database role");
b.Services.AddSingleton(NpgsqlDataSource.Create(db.ConnectionString));
b.Services.AddSingleton<Registry>();
b.Services.AddDataProtection().SetApplicationName("NaijaBudget.Admin.Test").UseEphemeralDataProtectionProvider();
b.Services.AddAntiforgery(o=>{o.Cookie.Name="__Host-nb-csrf";o.Cookie.SecurePolicy=CookieSecurePolicy.Always;o.Cookie.SameSite=SameSiteMode.Strict;});
b.Services.AddAuthentication("Staff").AddCookie("Staff",o=>{
    o.Cookie.Name="__Host-nb-staff";o.Cookie.HttpOnly=true;o.Cookie.SameSite=SameSiteMode.Strict;
    o.Cookie.SecurePolicy=CookieSecurePolicy.Always;o.LoginPath="/Login";o.ExpireTimeSpan=TimeSpan.FromMinutes(30);
    o.SlidingExpiration=false;
    o.Events.OnValidatePrincipal=async ctx=>{
        var name=ctx.Principal?.Identity?.Name??"";
        if(!invites.ContainsKey(name)||!Guid.TryParse(ctx.Principal?.FindFirst("sid")?.Value,out var id)||
            !await ctx.HttpContext.RequestServices.GetRequiredService<Registry>().Session(id,name,"read"))
            ctx.RejectPrincipal();
    };
});
b.Services.AddRateLimiter(o=>{
    o.RejectionStatusCode=429;
    o.AddFixedWindowLimiter("login",x=>{x.PermitLimit=15;x.Window=TimeSpan.FromMinutes(1);});
});
b.Services.AddAuthorization();
b.Services.AddRazorPages(o=>o.Conventions.AuthorizeFolder("/").AllowAnonymousToPage("/Login"));
b.WebHost.ConfigureKestrel(k=>k.Limits.MaxRequestBodySize=24000);
var app=b.Build();
if (b.Configuration["RENDER"]=="true")
{
    // Render terminates TLS before forwarding traffic to the container.
    app.Use(async (ctx,next)=>{
        if(ctx.Request.Path!="/health" && ctx.Request.Path!="/ready" &&
           ctx.Request.Headers["X-Forwarded-Proto"].ToString().Split(',').Last().Trim()!="https")
        {ctx.Response.StatusCode=400;return;}
        ctx.Request.Scheme="https";
        await next();
    });
}
app.Use(async(ctx,next)=>{
    ctx.Response.Headers.CacheControl="no-store";
    ctx.Response.Headers["Content-Security-Policy"]="default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
    ctx.Response.Headers["X-Robots-Tag"]="noindex, nofollow";
    ctx.Response.Headers["X-Content-Type-Options"]="nosniff";
    await next();
});
app.UseStaticFiles();
app.UseRouting();app.UseRateLimiter();app.UseAuthentication();app.UseAuthorization();
app.MapGet("/health",()=>Results.Ok());
app.MapGet("/ready",async(NpgsqlDataSource source)=>{
    await using var cmd=source.CreateCommand("SELECT 1 FROM authoring.draft LIMIT 1");
    await cmd.ExecuteScalarAsync();return Results.Ok();
});
app.MapGet("/api/v1/admin/queue",async(HttpContext ctx, Registry r)=>await r.List(invites[ctx.User.Identity!.Name!].User)).RequireAuthorization();
app.MapRazorPages();
app.Run();
public record Invite(Staff User,string Hash,string Key);
