package com.antreaskouloumis.wisesnack

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** What the user switched on, and the last brief from the page. */
object Store {
    private fun prefs(c: Context) = c.getSharedPreferences("shell", Context.MODE_PRIVATE)
    fun brief(c: Context): Brief? = prefs(c).getString("brief", null)?.let { runCatching { Brief.read(it) }.getOrNull() }
    fun setBrief(c: Context, brief: String) = prefs(c).edit().putString("brief", brief).apply()
    fun has(c: Context, key: String, default: Boolean = false) = prefs(c).getBoolean(key, default)
    fun set(c: Context, key: String, on: Boolean) = prefs(c).edit().putBoolean(key, on).apply()

    /** How many of the app's own screens are in view. The bubble stays away meanwhile. */
    var screens = 0
}

/** The quiet notification Android requires while the bubble is on. This app sends no reminders, because it is there to calm people down. */
object Notice {
    const val BUBBLE_ID = 1
    private const val BUBBLE = "bubble"

    fun bubble(c: Context): Notification {
        val off = PendingIntent.getService(c, 0, Intent(c, BubbleService::class.java).setAction(BubbleService.OFF), PendingIntent.FLAG_IMMUTABLE)
        val open = PendingIntent.getActivity(c, 1, PanelActivity.intent(c), PendingIntent.FLAG_IMMUTABLE)
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(BUBBLE, c.getString(R.string.channel_bubble), NotificationManager.IMPORTANCE_MIN))
        return Notification.Builder(c, BUBBLE).setSmallIcon(R.drawable.ic_notice).setColor(c.getColor(R.color.fire))
            .setContentTitle(c.getString(R.string.bubble_on)).setContentIntent(open)
            .addAction(Notification.Action.Builder(null, c.getString(R.string.turn_off), off).build()).setOngoing(true).build()
    }
}

/** Brings the bubble back after a restart or an update. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = BubbleService.start(context)
}
