package com.antreaskouloumis.wisesnack

import android.app.PendingIntent
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Binder
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Process
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit

/**
 * The way in for VitaGrade, the hub that holds the bubbles of all its apps in one. It hands out the bubble's picture and
 * the key to the panel. Only an app signed with the same key gets an answer.
 */
class Door : ContentProvider() {
    override fun onCreate(): Boolean {
        app = context!!.applicationContext
        return true
    }

    override fun call(method: String, arg: String?, extras: Bundle?): Bundle {
        val c = context!!
        if (c.packageManager.checkSignatures(Process.myUid(), Binder.getCallingUid()) != PackageManager.SIGNATURE_MATCH) throw SecurityException("Only for VitaGrade")
        // Calls arrive on a background thread, and everything here belongs to the main one
        val task = FutureTask { answer(c, method) }
        main.post(task)
        return task.get(5, TimeUnit.SECONDS)
    }

    private fun answer(c: Context, method: String): Bundle {
        when (method) {
            // The hub holds this bubble now, or gives it back
            "cover", "uncover" -> { Store.set(c, "hub", method == "cover"); BubbleService.refresh() }
            // The hub shows this bubble, so what the PC did arrives, also when the own bubble is off
            "wake" -> { Link.hold(c, this); main.removeCallbacks(rest); main.postDelayed(rest, AWAKE) }
            "rest" -> { main.removeCallbacks(rest); rest.run() }
        }
        val answer = Bundle()
        if (method != "look") return answer
        val (picture, words) = BubbleService.picture(c)
        answer.putParcelable("picture", picture)
        answer.putString("words", words)
        answer.putBoolean("seen", Store.screens > 0)
        answer.putBoolean("talks", false)
        answer.putParcelable("open", PendingIntent.getActivity(c, 2, PanelActivity.intent(c), PendingIntent.FLAG_IMMUTABLE))
        return answer
    }

    private val rest = Runnable { Link.release(this) }

    // Nothing to read or write here
    override fun query(uri: Uri, columns: Array<String>?, where: String?, values: Array<String>?, order: String?) = null
    override fun getType(uri: Uri) = null
    override fun insert(uri: Uri, values: ContentValues?) = null
    override fun delete(uri: Uri, where: String?, values: Array<String>?) = 0
    override fun update(uri: Uri, data: ContentValues?, where: String?, values: Array<String>?) = 0

    companion object {
        private const val HUB = "com.antreaskouloumis.vitagrade"

        /** Milliseconds until the link closes by itself, in case the hub never says so. */
        private const val AWAKE = 60_000L
        private val main = Handler(Looper.getMainLooper())
        private var app: Context? = null

        /** True while the hub holds this bubble. A hub that was removed or stopped by force holds nothing. */
        fun covered(c: Context): Boolean {
            if (!Store.has(c, "hub")) return false
            return try {
                val hub = c.packageManager.getApplicationInfo(HUB, 0)
                hub.enabled && hub.flags and ApplicationInfo.FLAG_STOPPED == 0
            } catch (_: PackageManager.NameNotFoundException) { false }
        }

        /** Tells the hub that the bubble looks different now, or that a screen of this app opened or closed. */
        fun tell() { app?.let { it.contentResolver.notifyChange(Uri.parse("content://${it.packageName}.door"), null) } }
    }
}
