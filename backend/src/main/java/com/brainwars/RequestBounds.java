package com.brainwars;
import java.io.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
@Component
@Order(-101)
public class RequestBounds extends OncePerRequestFilter {
 @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws ServletException,IOException {
  if(!req.getMethod().equals("POST")&&!req.getMethod().equals("PATCH")){chain.doFilter(req,res);return;}
  byte[] body=req.getInputStream().readNBytes(131073);if(body.length>131072){res.sendError(413,"Request too large");return;}
  chain.doFilter(new HttpServletRequestWrapper(req){@Override public ServletInputStream getInputStream(){ByteArrayInputStream input=new ByteArrayInputStream(body);return new ServletInputStream(){public int read(){return input.read();}public boolean isFinished(){return input.available()==0;}public boolean isReady(){return true;}public void setReadListener(ReadListener l){throw new UnsupportedOperationException();}};}@Override public BufferedReader getReader(){return new BufferedReader(new InputStreamReader(getInputStream(),java.nio.charset.StandardCharsets.UTF_8));}},res);
 }
}
