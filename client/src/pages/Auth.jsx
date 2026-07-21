import React, { useState } from "react";
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa";
import { signInWithPopup } from "firebase/auth";
import { auth, githubProvider, provider } from "../utils/firebase";
import axios from "axios";
import { ServerUrl } from "../App";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice";

function Auth({ isModel = false }) {
  const dispatch = useDispatch();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const finish = (user) => dispatch(setUserData(user));

  const handlePasswordAuth = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const result = await axios.post(ServerUrl + endpoint, { name, email, password }, { withCredentials: true });
      finish(result.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (oauthProvider, providerName) => {
    try {
      const response = await signInWithPopup(auth, oauthProvider);
      const result = await axios.post(ServerUrl + "/api/auth/oauth", {
        name: response.user.displayName || response.user.email.split("@")[0],
        email: response.user.email,
        provider: providerName,
      }, { withCredentials: true });
      finish(result.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "OAuth sign-in failed.");
    }
  };

  return (
    <div className={`${isModel ? "py-4" : "min-h-screen bg-[#f3f3f3] flex items-center justify-center px-6 py-20"}`}>
      <div className={`${isModel ? "max-w-md p-8 rounded-3xl" : "max-w-lg p-12 rounded-[32px]"} w-full bg-white shadow-2xl border border-gray-200`}>
        <div className="flex items-center justify-center gap-3 mb-6"><div className="bg-black text-white p-2 rounded-lg"><BsRobot size={18} /></div><h2 className="font-semibold text-lg">InterviewIQ.AI</h2></div>
        <h1 className="text-2xl md:text-3xl font-semibold text-center leading-snug mb-4">Continue with <span className="bg-green-100 text-green-600 px-3 py-1 rounded-full inline-flex items-center gap-2"><IoSparkles size={16} />AI Smart Interview</span></h1>
        <p className="text-gray-500 text-center text-sm leading-relaxed mb-8">Sign in to start AI-powered mock interviews and track your progress.</p>

        <form onSubmit={handlePasswordAuth} className="space-y-3">
          {mode === "register" && <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" className="w-full rounded-xl border border-gray-200 p-3" />}
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" className="w-full rounded-xl border border-gray-200 p-3" />
          <input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password (8+ characters)" className="w-full rounded-xl border border-gray-200 p-3" />
          <button disabled={loading} className="w-full rounded-full bg-black py-3 text-white disabled:opacity-50">{loading ? "Please wait..." : mode === "login" ? "Sign in with email" : "Create account"}</button>
        </form>
        <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")} className="mt-3 w-full text-sm text-green-600">{mode === "login" ? "Create an account" : "Already have an account? Sign in"}</button>
        <div className="my-5 flex items-center gap-3 text-xs text-gray-400"><span className="h-px flex-1 bg-gray-200" />OR<span className="h-px flex-1 bg-gray-200" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => handleOAuth(provider, "google")} className="flex items-center justify-center gap-3 rounded-full border border-gray-200 py-3"><FcGoogle size={20} />Google</button>
          <button type="button" onClick={() => handleOAuth(githubProvider, "github")} className="flex items-center justify-center gap-3 rounded-full border border-gray-200 py-3"><FaGithub size={18} />GitHub</button>
        </div>
        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export default Auth;
