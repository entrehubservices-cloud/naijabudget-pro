using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.AspNetCore.Authentication;
using NaijaBudget.Application;
using NaijaBudget.Infrastructure;
using Npgsql;
public class DeskModel(Dictionary<string,Invite> invites,Registry registry):PageModel
{
    public Staff Actor=>invites[User.Identity!.Name!].User;
    public List<Draft> Items {get;private set;}=[];
    public string? Error {get;private set;}
    public async Task OnGetAsync()=>Items=await registry.List(Actor);
    public async Task<IActionResult> OnPostAsync(string command,Guid id,string? note,IFormFile? file){
        if(command=="Logout"){
            await registry.Session(Guid.Parse(User.FindFirst("sid")!.Value),Actor.Name,"end");
            await HttpContext.SignOutAsync("Staff");return Redirect("/Login");
        }
        try{
            byte[]? bytes=null;
            if(command=="Import"){
                if(file==null||file.Length>8192||!file.FileName.EndsWith(".csv",StringComparison.OrdinalIgnoreCase))
                    throw new FormatException("Choose a CSV file under 8 KiB.");
                using var memory=new MemoryStream();await file.CopyToAsync(memory);bytes=memory.ToArray();
            }
            await registry.Save(Actor,bytes,id,command,note??"");
            return Redirect("/");
        }catch(UnauthorizedAccessException){return StatusCode(403);}
        catch(FormatException ex){Error=ex.Message;Response.StatusCode=400;}
        catch(PostgresException ex) when(ex.SqlState=="23505"){Error="This file or reporting period is already recorded. Check the existing entry.";Response.StatusCode=409;}
        await OnGetAsync();return Page();
    }
}
