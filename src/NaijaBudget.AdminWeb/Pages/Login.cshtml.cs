using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;
using NaijaBudget.Application;
using NaijaBudget.Infrastructure;
using OtpNet;

[EnableRateLimiting("login")]
public class LoginModel(Dictionary<string,Invite> invites, Registry registry):PageModel
{
    public bool Failed {get;private set;}
    public async Task<IActionResult> OnPostAsync(string? username,string? password,string? code){
        bool found=invites.TryGetValue(username?.Trim()??"",out var account);
        account??=invites.Values.First();
        var staff=account.User;
        var id=Guid.NewGuid();
        var valid=new PasswordHasher<Staff>().VerifyHashedPassword(staff,account.Hash,password??"")!=PasswordVerificationResult.Failed;
        if(!found|| !valid || code?.Length!=6 ||
            !new Totp(Base32Encoding.ToBytes(account.Key)).VerifyTotp(code,out var step,new VerificationWindow(1,1)) ||
            !await registry.Session(id,staff.Name,"create",step)){
            Failed=true;Response.StatusCode=401;return Page();
        }
        var identity=new ClaimsIdentity([new Claim(ClaimTypes.Name,staff.Name),new Claim(ClaimTypes.Role,staff.Role),new Claim("sid",id.ToString())],"Staff");
        await HttpContext.SignInAsync("Staff",new ClaimsPrincipal(identity));
        return Redirect("/");
    }
}
